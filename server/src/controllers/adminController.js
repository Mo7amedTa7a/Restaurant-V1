import Category from "../models/Category.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import {
  formatPublicSettings,
  getEffectiveTelegramConfig,
  getOrInitSettings,
} from "../services/settingsService.js";
import {
  discoverTelegramChats,
  getTelegramBotInfo,
  sendOrderToTelegram,
  sendTelegramTestMessage,
} from "../services/telegramService.js";
import {
  deleteCloudinaryImage,
  isCloudinaryConfigured,
  uploadImageDataUrl,
} from "../services/cloudinaryService.js";

const ALLOWED_ORDER_STATUSES = [
  "pending",
  "preparing",
  "delivering",
  "delivered",
  "cancelled",
];

function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function maskToken(token = "") {
  if (!token || token.length < 10) return "";
  return `${token.slice(0, 6)}••••••${token.slice(-4)}`;
}

// ==================== 1. ANALYTICS & OVERVIEW ====================

export async function getDashboardStats(req, res, next) {
  try {
    const days = [7, 14, 30].includes(Number(req.query.days))
      ? Number(req.query.days)
      : 14;

    const now = new Date();
    const todayStart = startOfDay(now);
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - 6);
    const monthStart = new Date(todayStart);
    monthStart.setDate(monthStart.getDate() - 29);
    const seriesStart = new Date(todayStart);
    seriesStart.setDate(seriesStart.getDate() - (days - 1));

    const [orders, users, productCount, categoryCount, settingsDoc] =
      await Promise.all([
        Order.find({}).sort({ createdAt: -1 }).lean(),
        User.find({}, { points: 1, role: 1, createdAt: 1 }).lean(),
        Product.countDocuments(),
        Category.countDocuments(),
        getOrInitSettings(),
      ]);

    const freeThreshold = Math.max(
      1,
      Number(settingsDoc.loyalty?.freeOrderPoints) || 100,
    );

    const makeBucket = () => ({
      revenue: 0,
      subtotal: 0,
      discount: 0,
      deliveryFee: 0,
      orders: 0,
    });

    const today = makeBucket();
    const week = makeBucket();
    const month = makeBucket();
    const allTime = makeBucket();

    const statusBreakdown = {
      pending: 0,
      preparing: 0,
      delivering: 0,
      delivered: 0,
      cancelled: 0,
    };

    let memberOrders = 0;
    let guestOrders = 0;
    let totalPointsEarned = 0;
    let totalPointsRedeemed = 0;
    let freeOrdersCount = 0;

    // Daily series map
    const dailyMap = new Map();
    for (let i = 0; i < days; i++) {
      const d = new Date(seriesStart);
      d.setDate(seriesStart.getDate() + i);
      const key = formatDateKey(d);
      dailyMap.set(key, {
        date: key,
        label: d.toLocaleDateString("ar-EG", { day: "numeric", month: "short" }),
        revenue: 0,
        orders: 0,
      });
    }

    // Top products map
    const productSales = new Map();

    for (const ord of orders) {
      const st = ord.status || "pending";
      if (statusBreakdown[st] !== undefined) {
        statusBreakdown[st] += 1;
      }

      if (ord.isGuest) guestOrders += 1;
      else memberOrders += 1;

      if (st === "cancelled") continue;

      const created = new Date(ord.createdAt);
      const finalTotal = Number(ord.finalTotal) || 0;
      const subtotal = Number(ord.subtotal) || 0;
      const discount = Number(ord.discount) || 0;
      const deliveryFee = Number(ord.deliveryFee) || 0;

      const addTo = (b) => {
        b.revenue += finalTotal;
        b.subtotal += subtotal;
        b.discount += discount;
        b.deliveryFee += deliveryFee;
        b.orders += 1;
      };

      addTo(allTime);
      if (created >= monthStart) addTo(month);
      if (created >= weekStart) addTo(week);
      if (created >= todayStart) addTo(today);

      totalPointsEarned += Number(ord.pointsEarned) || 0;
      totalPointsRedeemed += Number(ord.pointsRedeemed) || 0;
      if (ord.pointsRedeemed > 0) freeOrdersCount += 1;

      const dayKey = formatDateKey(created);
      const dayEntry = dailyMap.get(dayKey);
      if (dayEntry) {
        dayEntry.revenue += finalTotal;
        dayEntry.orders += 1;
      }

      for (const item of ord.items || []) {
        const key = String(item.productId ?? item.name);
        const cur = productSales.get(key) || {
          productId: item.productId,
          name: item.name,
          quantity: 0,
          revenue: 0,
        };
        cur.quantity += Number(item.quantity) || 0;
        cur.revenue += Number(item.lineTotal) || 0;
        productSales.set(key, cur);
      }
    }

    const topProducts = Array.from(productSales.values())
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .slice(0, 8);

    const customersOnly = users.filter((u) => u.role !== "admin");
    const totalActivePoints = users.reduce(
      (sum, u) => sum + (Number(u.points) || 0),
      0,
    );
    const eligibleForFreeCount = users.filter(
      (u) => (Number(u.points) || 0) >= freeThreshold,
    ).length;

    const avgOrderValue =
      allTime.orders > 0 ? Math.round(allTime.revenue / allTime.orders) : 0;

    const recentOrders = orders.slice(0, 6).map((ord) => ({
      orderId: ord.orderId,
      customerName: ord.customerName,
      phone: ord.phone,
      finalTotal: ord.finalTotal,
      discount: ord.discount,
      status: ord.status,
      isGuest: ord.isGuest,
      itemsCount: (ord.items || []).reduce((s, i) => s + (i.quantity || 0), 0),
      createdAt: new Date(ord.createdAt).toLocaleString("ar-EG", {
        dateStyle: "short",
        timeStyle: "short",
      }),
    }));

    return res.json({
      summary: {
        today,
        week,
        month,
        allTime,
        avgOrderValue,
        totalOrdersAll: orders.length,
        productCount,
        categoryCount,
        activeRecipientsCount: (settingsDoc.telegram?.recipients || []).filter(
          (r) => r.active,
        ).length,
      },
      statusBreakdown,
      customerSplit: {
        memberOrders,
        guestOrders,
      },
      loyaltyStats: {
        enabled: settingsDoc.loyalty?.enabled !== false,
        freeOrderPoints: freeThreshold,
        totalCustomers: customersOnly.length,
        totalUsers: users.length,
        totalActivePoints,
        eligibleForFreeCount,
        totalPointsEarned,
        totalPointsRedeemed,
        freeOrdersCount,
        totalDiscountGiven: allTime.discount,
      },
      dailySeries: Array.from(dailyMap.values()),
      topProducts,
      recentOrders,
      isOrderingOpen: settingsDoc.site?.isOrderingOpen !== false,
    });
  } catch (err) {
    next(err);
  }
}

// ==================== 2. ORDERS MANAGEMENT ====================

export async function getAdminOrders(req, res, next) {
  try {
    const status = String(req.query.status || "all").trim();
    const search = String(req.query.search || "").trim();
    const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 80));

    const filter = {};
    if (status && status !== "all" && ALLOWED_ORDER_STATUSES.includes(status)) {
      filter.status = status;
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(escaped, "i");
      filter.$or = [
        { orderId: rx },
        { customerName: rx },
        { phone: rx },
        { address: rx },
      ];
    }

    const docs = await Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const orders = docs.map((ord) => ({
      ...ord,
      _id: ord._id.toString(),
      createdAtFormatted: new Date(ord.createdAt).toLocaleString("ar-EG", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    }));

    return res.json({ orders });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const { orderId } = req.params;
    const status = String(req.body.status || "").trim();

    if (!ALLOWED_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: "حالة الطلب غير صالحة." });
    }

    const order = await Order.findOneAndUpdate(
      { orderId },
      { $set: { status } },
      { new: true },
    );

    if (!order) {
      return res.status(404).json({ message: "الطلب غير موجود." });
    }

    return res.json({ order });
  } catch (err) {
    next(err);
  }
}

export async function resendOrderTelegram(req, res, next) {
  try {
    const { orderId } = req.params;
    const order = await Order.findOne({ orderId });
    if (!order) {
      return res.status(404).json({ message: "الطلب غير موجود." });
    }

    let pointsBalance = 0;
    if (order.userId) {
      const user = await User.findById(order.userId).lean();
      pointsBalance = user?.points || 0;
    }

    const tg = await sendOrderToTelegram(order, pointsBalance);
    if (tg.ok) {
      order.telegramSent = true;
      order.telegramMessageId = tg.messageId;
      order.telegramRecipientsCount = tg.sentCount || 1;
      await order.save();
    }

    return res.json({
      ok: tg.ok,
      sentCount: tg.sentCount || 0,
      totalRecipients: tg.totalRecipients || 0,
      error: tg.error || null,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteOrder(req, res, next) {
  try {
    const { orderId } = req.params;
    const deleted = await Order.findOneAndDelete({ orderId });
    if (!deleted) {
      return res.status(404).json({ message: "الطلب غير موجود." });
    }
    return res.json({ ok: true, orderId });
  } catch (err) {
    next(err);
  }
}

// ==================== 3. CUSTOMERS & POINTS MANAGEMENT ====================

export async function getCustomers(req, res, next) {
  try {
    const search = String(req.query.search || "").trim();
    const sortBy = String(req.query.sort || "points").trim();

    const filter = {};
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(escaped, "i");
      filter.$or = [{ name: rx }, { phone: rx }, { address: rx }];
    }

    const [users, orderAgg] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).lean(),
      Order.aggregate([
        { $match: { userId: { $ne: null }, status: { $ne: "cancelled" } } },
        {
          $group: {
            _id: "$userId",
            ordersCount: { $sum: 1 },
            totalSpent: { $sum: "$finalTotal" },
            lastOrderAt: { $max: "$createdAt" },
          },
        },
      ]),
    ]);

    const statsMap = new Map(orderAgg.map((row) => [row._id.toString(), row]));

    let customers = users.map((u) => {
      const st = statsMap.get(u._id.toString());
      return {
        id: u._id.toString(),
        name: u.name,
        phone: u.phone,
        address: u.address || "",
        points: Number(u.points) || 0,
        role: u.role || "customer",
        ordersCount: st?.ordersCount || 0,
        totalSpent: st?.totalSpent || 0,
        lastOrderAt: st?.lastOrderAt
          ? new Date(st.lastOrderAt).toLocaleDateString("ar-EG")
          : null,
        createdAt: new Date(u.createdAt).toLocaleDateString("ar-EG"),
        createdAtTs: new Date(u.createdAt).getTime(),
        pointsHistory: (u.pointsHistory || []).slice(-10).reverse(),
      };
    });

    if (sortBy === "points") {
      customers.sort((a, b) => b.points - a.points);
    } else if (sortBy === "spent") {
      customers.sort((a, b) => b.totalSpent - a.totalSpent);
    } else if (sortBy === "orders") {
      customers.sort((a, b) => b.ordersCount - a.ordersCount);
    } else {
      customers.sort((a, b) => b.createdAtTs - a.createdAtTs);
    }

    return res.json({ customers });
  } catch (err) {
    next(err);
  }
}

export async function getCustomerDetails(req, res, next) {
  try {
    const user = await User.findById(req.params.id).lean();
    if (!user) {
      return res.status(404).json({ message: "العميل غير موجود." });
    }

    const orders = await Order.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    return res.json({
      customer: {
        id: user._id.toString(),
        name: user.name,
        phone: user.phone,
        address: user.address || "",
        points: Number(user.points) || 0,
        role: user.role,
        pointsHistory: (user.pointsHistory || []).slice().reverse().map((h) => ({
          ...h,
          createdAtFormatted: new Date(h.createdAt).toLocaleString("ar-EG", {
            dateStyle: "short",
            timeStyle: "short",
          }),
        })),
      },
      orders: orders.map((o) => ({
        orderId: o.orderId,
        finalTotal: o.finalTotal,
        discount: o.discount,
        pointsEarned: o.pointsEarned,
        pointsRedeemed: o.pointsRedeemed,
        status: o.status,
        items: o.items,
        createdAt: new Date(o.createdAt).toLocaleString("ar-EG", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function adjustCustomerPoints(req, res, next) {
  try {
    const { id } = req.params;
    const mode = String(req.body.mode || "add").trim(); // "add" | "subtract" | "set"
    const amount = Math.floor(Number(req.body.amount));
    const reason =
      String(req.body.reason || "").trim() || "تعديل يدوي من لوحة التحكم";

    if (!["add", "subtract", "set"].includes(mode)) {
      return res.status(400).json({ message: "نوع التعديل غير صالح." });
    }
    if (!Number.isFinite(amount) || amount < 0 || amount > 100000) {
      return res.status(400).json({ message: "أدخل عدد نقاط صحيح." });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "العميل غير موجود." });
    }

    const currentPoints = Number(user.points) || 0;
    let newPoints = currentPoints;

    if (mode === "add") {
      newPoints = currentPoints + amount;
    } else if (mode === "subtract") {
      newPoints = Math.max(0, currentPoints - amount);
    } else if (mode === "set") {
      newPoints = Math.max(0, amount);
    }

    const delta = newPoints - currentPoints;
    user.points = newPoints;
    user.pointsHistory.push({
      delta,
      balanceAfter: newPoints,
      reason,
      byAdmin: true,
      createdAt: new Date(),
    });
    if (user.pointsHistory.length > 50) {
      user.pointsHistory = user.pointsHistory.slice(-50);
    }

    await user.save();

    return res.json({
      customer: {
        id: user._id.toString(),
        name: user.name,
        phone: user.phone,
        points: user.points,
        role: user.role,
      },
      delta,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCustomerRole(req, res, next) {
  try {
    const { id } = req.params;
    const role = String(req.body.role || "").trim();

    if (!["customer", "admin"].includes(role)) {
      return res.status(400).json({ message: "الصلاحية غير صالحة." });
    }
    if (req.user._id.toString() === id && role !== "admin") {
      return res
        .status(400)
        .json({ message: "لا يمكنك إزالة صلاحية الأدمن من حسابك الحالي." });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { $set: { role } },
      { new: true },
    );
    if (!user) {
      return res.status(404).json({ message: "المستخدم غير موجود." });
    }

    return res.json({ customer: user.toPublic() });
  } catch (err) {
    next(err);
  }
}

export async function deleteCustomer(req, res, next) {
  try {
    const { id } = req.params;
    if (req.user._id.toString() === id) {
      return res
        .status(400)
        .json({ message: "لا يمكنك حذف حساب الأدمن الذي تستخدمه حالياً." });
    }

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "المستخدم غير موجود." });
    }

    return res.json({ ok: true, id });
  } catch (err) {
    next(err);
  }
}

// ==================== 4. MENU & CATEGORIES CRUD ====================

export async function getAdminMenu(_req, res, next) {
  try {
    const [categories, products] = await Promise.all([
      Category.find({}, { _id: 0, __v: 0 }).sort({ order: 1, id: 1 }).lean(),
      Product.find({}, { _id: 0, __v: 0 }).sort({ categoryId: 1, id: 1 }).lean(),
    ]);
    return res.json({ categories, products });
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const name = String(req.body.name || "").trim();
    const subtitle = String(req.body.subtitle || "").trim() || undefined;
    if (name.length < 2) {
      return res.status(400).json({ message: "اكتب اسم القسم (حرفين على الأقل)." });
    }

    const last = await Category.findOne().sort({ id: -1 }).lean();
    const nextId = (last?.id || 0) + 1;
    const order = Number.isFinite(Number(req.body.order))
      ? Number(req.body.order)
      : nextId;

    const category = await Category.create({ id: nextId, name, subtitle, order });
    return res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const id = Number(req.params.id);
    const name = String(req.body.name || "").trim();
    const subtitle = String(req.body.subtitle || "").trim() || undefined;
    const order = Number(req.body.order);

    if (name.length < 2) {
      return res.status(400).json({ message: "اكتب اسم القسم." });
    }

    const update = { name, subtitle };
    if (Number.isFinite(order)) update.order = order;

    const category = await Category.findOneAndUpdate(
      { id },
      { $set: update },
      { new: true },
    );
    if (!category) {
      return res.status(404).json({ message: "القسم غير موجود." });
    }

    return res.json({ category });
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const id = Number(req.params.id);
    const count = await Product.countDocuments({ categoryId: id });
    if (count > 0) {
      return res.status(400).json({
        message: `لا يمكن حذف القسم لوجود ${count} صنف بداخله. انقل أو احذف الأصناف أولاً.`,
      });
    }

    const deleted = await Category.findOneAndDelete({ id });
    if (!deleted) {
      return res.status(404).json({ message: "القسم غير موجود." });
    }

    return res.json({ ok: true, id });
  } catch (err) {
    next(err);
  }
}

function normalizeProductPayload(body) {
  const name = String(body.name || "").trim();
  const description = String(body.description || "").trim();
  const categoryId = Number(body.categoryId);
  const group = String(body.group || "").trim() || undefined;
  const image = String(body.image || "").trim();
  const imagePublicId = String(body.imagePublicId || "").trim();
  const available = body.available !== undefined ? Boolean(body.available) : true;

  let options;
  if (Array.isArray(body.options) && body.options.length > 0) {
    const cleaned = body.options
      .map((o) => ({
        label: String(o.label || "").trim(),
        price: Math.max(0, Number(o.price) || 0),
      }))
      .filter((o) => o.label.length > 0);
    if (cleaned.length > 0) {
      options = cleaned;
    }
  }

  let price = Math.max(0, Number(body.price) || 0);
  if (options && options.length > 0) {
    price = options[0].price;
  }

  return {
    name,
    description,
    categoryId,
    group,
    image,
    imagePublicId,
    available,
    price,
    options,
  };
}

export async function createProduct(req, res, next) {
  try {
    const payload = normalizeProductPayload(req.body);
    if (payload.name.length < 2) {
      return res.status(400).json({ message: "اكتب اسم الصنف." });
    }
    if (!Number.isFinite(payload.categoryId)) {
      return res.status(400).json({ message: "اختر القسم التابع له الصنف." });
    }

    const catExists = await Category.exists({ id: payload.categoryId });
    if (!catExists) {
      return res.status(400).json({ message: "القسم المختار غير موجود." });
    }

    const last = await Product.findOne().sort({ id: -1 }).lean();
    const nextId = (last?.id || 0) + 1;

    const product = await Product.create({ id: nextId, ...payload });
    return res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const id = Number(req.params.id);
    const payload = normalizeProductPayload(req.body);

    if (payload.name.length < 2) {
      return res.status(400).json({ message: "اكتب اسم الصنف." });
    }

    const existing = await Product.findOne({ id }).lean();
    if (!existing) {
      return res.status(404).json({ message: "الصنف غير موجود." });
    }

    // Preserve previous imagePublicId if image URL didn't change
    if (!payload.imagePublicId && payload.image === existing.image) {
      payload.imagePublicId = existing.imagePublicId || "";
    }

    const updateDoc = { $set: payload };
    if (!payload.options) {
      delete updateDoc.$set.options;
      updateDoc.$unset = { options: "" };
    }
    if (!payload.group) {
      delete updateDoc.$set.group;
      updateDoc.$unset = { ...(updateDoc.$unset || {}), group: "" };
    }

    const product = await Product.findOneAndUpdate({ id }, updateDoc, {
      new: true,
    });

    if (
      existing.imagePublicId &&
      existing.imagePublicId !== payload.imagePublicId
    ) {
      deleteCloudinaryImage(existing.imagePublicId);
    }

    return res.json({ product });
  } catch (err) {
    next(err);
  }
}

export async function toggleProductAvailability(req, res, next) {
  try {
    const id = Number(req.params.id);
    const product = await Product.findOne({ id });
    if (!product) {
      return res.status(404).json({ message: "الصنف غير موجود." });
    }
    product.available = !product.available;
    await product.save();
    return res.json({ product });
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const id = Number(req.params.id);
    const deleted = await Product.findOneAndDelete({ id });
    if (!deleted) {
      return res.status(404).json({ message: "الصنف غير موجود." });
    }
    if (deleted.imagePublicId) {
      deleteCloudinaryImage(deleted.imagePublicId);
    }
    return res.json({ ok: true, id });
  } catch (err) {
    next(err);
  }
}

export async function uploadProductImage(req, res, next) {
  try {
    const subfolder = req.body.folder === "hero" ? "hero" : "menu";
    const uploaded = await uploadImageDataUrl(req.body.dataUrl, { subfolder });
    return res.status(201).json(uploaded);
  } catch (err) {
    return res.status(400).json({
      message: err?.message || "فشل رفع الصورة إلى Cloudinary.",
    });
  }
}

// ==================== 5. SETTINGS & LOYALTY CONTROL ====================

export async function getAdminSettings(_req, res, next) {
  try {
    const doc = await getOrInitSettings({ includeSecret: true });
    const tgCfg = await getEffectiveTelegramConfig();
    const pub = formatPublicSettings(doc);

    return res.json({
      site: pub.site,
      cloudinaryConfigured: isCloudinaryConfigured(),
      loyalty: {
        enabled: doc.loyalty?.enabled !== false,
        egpPerPoint: Number(doc.loyalty?.egpPerPoint) || 10,
        freeOrderPoints: Number(doc.loyalty?.freeOrderPoints) || 100,
        freeOrderMaxEgp: Number(doc.loyalty?.freeOrderMaxEgp) || 150,
        welcomeBonusPoints: Number(doc.loyalty?.welcomeBonusPoints) || 0,
      },
      telegram: {
        hasBotToken: Boolean(tgCfg.token),
        maskedToken: maskToken(tgCfg.token),
        usingOverrideToken: tgCfg.usingOverrideToken,
        recipients: (doc.telegram?.recipients || []).map((r) => ({
          id: r._id.toString(),
          name: r.name,
          chatId: r.chatId,
          roleLabel: r.roleLabel,
          active: r.active,
          addedAt: r.addedAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSiteSettings(req, res, next) {
  try {
    const doc = await getOrInitSettings();
    const body = req.body || {};

    const phoneNumbers = Array.isArray(body.phoneNumbers)
      ? body.phoneNumbers.map((p) => String(p).trim()).filter(Boolean)
      : doc.site.phoneNumbers;

    const prevHeroPublicId = doc.site?.heroImagePublicId || "";
    const nextHeroImage = String(body.heroImage ?? doc.site.heroImage).trim();
    const nextHeroPublicId =
      body.heroImagePublicId !== undefined
        ? String(body.heroImagePublicId).trim()
        : nextHeroImage === doc.site.heroImage
          ? prevHeroPublicId
          : "";

    doc.site = {
      restaurantName:
        String(body.restaurantName || doc.site.restaurantName).trim() || "FOMO",
      tagline: String(body.tagline ?? doc.site.tagline).trim(),
      heroDescription: String(
        body.heroDescription ?? doc.site.heroDescription,
      ).trim(),
      heroImage: nextHeroImage,
      heroImagePublicId: nextHeroPublicId,
      locationBadge: String(body.locationBadge ?? doc.site.locationBadge).trim(),
      address: String(body.address ?? doc.site.address).trim(),
      contactEmail: String(
        body.contactEmail ?? doc.site.contactEmail ?? "",
      ).trim(),
      phoneNumbers,
      workingHours: String(body.workingHours ?? doc.site.workingHours).trim(),
      deliveryFee: Math.max(0, Number(body.deliveryFee) || 0),
      isOrderingOpen:
        body.isOrderingOpen !== undefined
          ? Boolean(body.isOrderingOpen)
          : doc.site.isOrderingOpen,
      closedMessage: String(body.closedMessage ?? doc.site.closedMessage).trim(),
      social: {
        facebook: String(
          body.social?.facebook ?? doc.site.social?.facebook ?? "",
        ).trim(),
        instagram: String(
          body.social?.instagram ?? doc.site.social?.instagram ?? "",
        ).trim(),
        tiktok: String(
          body.social?.tiktok ?? doc.site.social?.tiktok ?? "",
        ).trim(),
      },
    };

    await doc.save();

    if (prevHeroPublicId && prevHeroPublicId !== nextHeroPublicId) {
      deleteCloudinaryImage(prevHeroPublicId);
    }

    return res.json(formatPublicSettings(doc));
  } catch (err) {
    next(err);
  }
}

export async function updateLoyaltySettings(req, res, next) {
  try {
    const doc = await getOrInitSettings();
    const body = req.body || {};

    const egpPerPoint = Math.max(1, Math.min(1000, Math.floor(Number(body.egpPerPoint) || 10)));
    const freeOrderPoints = Math.max(1, Math.min(100000, Math.floor(Number(body.freeOrderPoints) || 100)));
    const freeOrderMaxEgp = Math.max(1, Math.min(10000, Math.floor(Number(body.freeOrderMaxEgp) || 150)));
    const welcomeBonusPoints = Math.max(0, Math.min(10000, Math.floor(Number(body.welcomeBonusPoints) || 0)));

    doc.loyalty = {
      enabled: body.enabled !== undefined ? Boolean(body.enabled) : true,
      egpPerPoint,
      freeOrderPoints,
      freeOrderMaxEgp,
      welcomeBonusPoints,
    };

    await doc.save();
    return res.json({
      loyalty: doc.loyalty,
      publicLoyalty: formatPublicSettings(doc).loyalty,
    });
  } catch (err) {
    next(err);
  }
}

// ==================== 6. TELEGRAM MULTI-RECIPIENT BOT MANAGER ====================

export async function getTelegramDashboard(_req, res, next) {
  try {
    const [doc, tgCfg, botInfo] = await Promise.all([
      getOrInitSettings({ includeSecret: true }),
      getEffectiveTelegramConfig(),
      getTelegramBotInfo(),
    ]);

    return res.json({
      hasBotToken: Boolean(tgCfg.token),
      maskedToken: maskToken(tgCfg.token),
      usingOverrideToken: tgCfg.usingOverrideToken,
      bot: botInfo.bot,
      botError: botInfo.error || null,
      recipients: (doc.telegram?.recipients || []).map((r) => ({
        id: r._id.toString(),
        name: r.name,
        chatId: r.chatId,
        roleLabel: r.roleLabel,
        active: r.active,
        addedAt: r.addedAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function discoverTelegramRecipients(_req, res, next) {
  try {
    const result = await discoverTelegramChats();
    return res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function addTelegramRecipient(req, res, next) {
  try {
    const name = String(req.body.name || "").trim();
    const chatId = String(req.body.chatId || "").replace(/\s+/g, "").trim();
    const roleLabel = String(req.body.roleLabel || "فريق العمل").trim();

    if (name.length < 2) {
      return res.status(400).json({ message: "اكتب اسم الشخص أو الجروب." });
    }
    if (!/^-?\d{5,20}$/.test(chatId)) {
      return res.status(400).json({
        message: "رقم الـ Chat ID غير صحيح (لازم يكون أرقام فقط، أو يبدأ بـ - للجروبات).",
      });
    }

    const doc = await getOrInitSettings({ includeSecret: true });
    const exists = (doc.telegram.recipients || []).some(
      (r) => String(r.chatId).trim() === chatId,
    );
    if (exists) {
      return res
        .status(409)
        .json({ message: "الـ Chat ID ده مضاف بالفعل في القائمة." });
    }

    doc.telegram.recipients.push({
      name,
      chatId,
      roleLabel,
      active: true,
      addedAt: new Date(),
    });
    await doc.save();

    const added = doc.telegram.recipients[doc.telegram.recipients.length - 1];
    return res.status(201).json({
      recipient: {
        id: added._id.toString(),
        name: added.name,
        chatId: added.chatId,
        roleLabel: added.roleLabel,
        active: added.active,
        addedAt: added.addedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTelegramRecipient(req, res, next) {
  try {
    const { recipientId } = req.params;
    const doc = await getOrInitSettings({ includeSecret: true });
    const rec = doc.telegram.recipients.id(recipientId);

    if (!rec) {
      return res.status(404).json({ message: "المستلم غير موجود." });
    }

    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (name.length >= 2) rec.name = name;
    }
    if (req.body.roleLabel !== undefined) {
      rec.roleLabel = String(req.body.roleLabel).trim() || "فريق العمل";
    }
    if (req.body.active !== undefined) {
      rec.active = Boolean(req.body.active);
    }

    await doc.save();
    return res.json({
      recipient: {
        id: rec._id.toString(),
        name: rec.name,
        chatId: rec.chatId,
        roleLabel: rec.roleLabel,
        active: rec.active,
        addedAt: rec.addedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteTelegramRecipient(req, res, next) {
  try {
    const { recipientId } = req.params;
    const doc = await getOrInitSettings({ includeSecret: true });
    const rec = doc.telegram.recipients.id(recipientId);
    if (!rec) {
      return res.status(404).json({ message: "المستلم غير موجود." });
    }
    rec.deleteOne();
    await doc.save();
    return res.json({ ok: true, id: recipientId });
  } catch (err) {
    next(err);
  }
}

export async function testTelegram(req, res, next) {
  try {
    const chatId = req.body.chatId ? String(req.body.chatId).trim() : null;
    const name = req.body.name ? String(req.body.name).trim() : "";
    const result = await sendTelegramTestMessage({ chatId, name });
    return res.status(result.ok ? 200 : 400).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateTelegramToken(req, res, next) {
  try {
    const token = String(req.body.botToken || "").trim();
    const doc = await getOrInitSettings({ includeSecret: true });
    doc.telegram.botTokenOverride = token;
    await doc.save();

    const botInfo = await getTelegramBotInfo();
    return res.json({
      ok: true,
      hasBotToken: Boolean(botInfo.configured),
      maskedToken: maskToken(token || process.env.TELEGRAM_BOT_TOKEN || ""),
      bot: botInfo.bot,
      botError: botInfo.error || null,
    });
  } catch (err) {
    next(err);
  }
}
