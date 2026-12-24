import crypto from "node:crypto";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import { calculateOrderTotals, getLoyaltyConfig } from "../config/loyalty.js";
import { sendOrderToTelegram } from "../services/telegramService.js";
import { getOrInitSettings } from "../services/settingsService.js";

function generateOrderId() {
  const num = crypto.randomInt(1000, 9999);
  return `FOMO-${num}`;
}

export async function createOrder(req, res, next) {
  try {
    const settingsDoc = await getOrInitSettings();
    if (settingsDoc.site?.isOrderingOpen === false) {
      return res.status(400).json({
        message:
          settingsDoc.site.closedMessage ||
          "المطعم مغلق حالياً لاستقبال الطلبات، نرحب بكم قريباً!",
      });
    }

    const customerName = String(req.body.customerName || "").trim();
    const phone = String(req.body.phone || "").replace(/\s+/g, "").trim();
    const altPhone = String(req.body.altPhone || "").replace(/\s+/g, "").trim();
    const address = String(req.body.address || "").trim();
    const notes = String(req.body.notes || "").trim();
    const useFreeOrder = Boolean(req.body.useFreeOrder);
    const rawItems = Array.isArray(req.body.items) ? req.body.items : [];

    if (customerName.length < 2) {
      return res.status(400).json({ message: "من فضلك اكتب اسمك بالكامل." });
    }
    if (!/^\d{10,15}$/.test(phone)) {
      return res
        .status(400)
        .json({ message: "من فضلك اكتب رقم تليفون صحيح (أرقام فقط)." });
    }
    if (address.length < 5) {
      return res.status(400).json({ message: "من فضلك اكتب العنوان بالتفصيل." });
    }
    if (rawItems.length === 0) {
      return res.status(400).json({ message: "السلة فاضية، ضيف أصناف الأول." });
    }

    // Validate items & compute authoritative prices from MongoDB
    const productIds = [
      ...new Set(rawItems.map((i) => Number(i.productId || i.id))),
    ];
    const dbProducts = await Product.find({ id: { $in: productIds } }).lean();
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    const verifiedItems = [];
    let subtotal = 0;

    for (const reqItem of rawItems) {
      const pid = Number(reqItem.productId || reqItem.id);
      const qty = Math.max(
        1,
        Math.min(50, Math.floor(Number(reqItem.quantity) || 1)),
      );
      const prod = productMap.get(pid);

      if (!prod) {
        return res
          .status(400)
          .json({ message: `المنتج رقم ${pid} غير موجود في المنيو.` });
      }
      if (prod.available === false) {
        return res
          .status(400)
          .json({ message: `الصنف "${prod.name}" غير متاح حالياً.` });
      }

      let unitPrice = Number(prod.price);
      let optionLabel = null;

      if (Array.isArray(prod.options) && prod.options.length > 0) {
        let matched = null;
        if (reqItem.optionLabel) {
          matched = prod.options.find((o) => o.label === reqItem.optionLabel);
        }
        if (!matched && Number.isInteger(reqItem.optionIndex)) {
          matched = prod.options[reqItem.optionIndex];
        }
        if (!matched) {
          matched = prod.options[0];
        }
        unitPrice = Number(matched.price);
        optionLabel = matched.label;
      }

      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;

      verifiedItems.push({
        productId: prod.id,
        name: prod.name,
        optionLabel,
        price: unitPrice,
        quantity: qty,
        lineTotal,
      });
    }

    const isLoggedIn = Boolean(req.user);
    const currentPoints = isLoggedIn ? Number(req.user.points) || 0 : 0;
    const loyaltyCfg = getLoyaltyConfig(settingsDoc.loyalty);
    const deliveryFee = Math.max(0, Number(settingsDoc.site?.deliveryFee) || 0);

    const totals = calculateOrderTotals({
      subtotal,
      deliveryFee,
      isLoggedIn,
      userPoints: currentPoints,
      useFreeOrder,
      loyaltyConfig: loyaltyCfg,
    });

    // Atomically update logged-in user's points (prevents double-redeem race condition)
    let updatedUser = null;
    if (isLoggedIn) {
      const filter =
        totals.pointsRedeemed > 0
          ? { _id: req.user._id, points: { $gte: totals.pointsRedeemed } }
          : { _id: req.user._id };

      const deltaPoints = totals.pointsEarned - totals.pointsRedeemed;
      const expectedBalance = Math.max(0, currentPoints + deltaPoints);
      const historyEntry =
        deltaPoints !== 0
          ? {
              delta: deltaPoints,
              balanceAfter: expectedBalance,
              reason:
                totals.pointsRedeemed > 0
                  ? `استبدال أوردر مجاني (${totals.pointsRedeemed}- / +${totals.pointsEarned})`
                  : `نقاط مكتسبة من طلب جديد`,
              byAdmin: false,
              createdAt: new Date(),
            }
          : null;

      const updateOp = {
        $inc: { points: deltaPoints },
        $set: { address },
      };
      if (historyEntry) {
        updateOp.$push = {
          pointsHistory: { $each: [historyEntry], $slice: -50 },
        };
      }

      updatedUser = await User.findOneAndUpdate(filter, updateOp, { new: true });

      if (!updatedUser) {
        return res.status(409).json({
          message:
            "رصيد نقاطك غير كافٍ لاستبدال الأوردر المجاني، حدّث الصفحة وجرّب تاني.",
        });
      }
    }

    // Create Order document in MongoDB (retry orderId on rare collision)
    let order;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        order = await Order.create({
          orderId: generateOrderId(),
          userId: req.user ? req.user._id : null,
          isGuest: !isLoggedIn,
          customerName,
          phone,
          altPhone,
          address,
          notes,
          items: verifiedItems,
          subtotal: totals.subtotal,
          deliveryFee: totals.deliveryFee,
          discount: totals.discount,
          finalTotal: totals.finalTotal,
          paymentMethod: "cash_on_delivery",
          pointsRedeemed: totals.pointsRedeemed,
          pointsEarned: totals.pointsEarned,
          isCompletelyFree: totals.isCompletelyFree,
        });
        break;
      } catch (err) {
        if (err.code !== 11000 || attempt === 2) throw err;
      }
    }

    // Broadcast order notification to all active Telegram recipients
    const newPointsBalance = updatedUser ? updatedUser.points : 0;
    const tg = await sendOrderToTelegram(order, newPointsBalance);

    if (tg.ok) {
      order.telegramSent = true;
      order.telegramMessageId = tg.messageId;
      order.telegramRecipientsCount = tg.sentCount || 1;
      await order.save();
    } else {
      console.warn("⚠️ Telegram delivery failed for", order.orderId, tg.error);
    }

    return res.status(201).json({
      order: {
        orderId: order.orderId,
        createdAt: order.createdAt.toLocaleString("ar-EG", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
        customerName: order.customerName,
        phone: order.phone,
        altPhone: order.altPhone,
        address: order.address,
        notes: order.notes,
        isLoggedIn: !order.isGuest,
        items: order.items,
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        discount: order.discount,
        finalTotal: order.finalTotal,
        pointsRedeemed: order.pointsRedeemed,
        pointsEarned: order.pointsEarned,
        isCompletelyFree: order.isCompletelyFree,
        status: order.status,
        newPointsBalance,
      },
      user: updatedUser ? updatedUser.toPublic() : null,
      telegramSent: tg.ok,
      telegramSentCount: tg.sentCount || 0,
      telegramWarning: tg.ok ? null : tg.error,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const docs = await Order.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const orders = docs.map((ord) => ({
      orderId: ord.orderId,
      createdAt: new Date(ord.createdAt).toLocaleString("ar-EG", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
      items: ord.items,
      subtotal: ord.subtotal,
      deliveryFee: ord.deliveryFee || 0,
      discount: ord.discount,
      finalTotal: ord.finalTotal,
      pointsRedeemed: ord.pointsRedeemed,
      pointsEarned: ord.pointsEarned,
      isCompletelyFree: ord.isCompletelyFree,
      status: ord.status,
      address: ord.address,
    }));

    return res.json({
      orders,
      points: req.user.points,
    });
  } catch (err) {
    next(err);
  }
}
