import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router";
import { clearCart } from "../../features/cartSlice/cartSlice";
import { setUserData } from "../../features/auth/AuthSlice";
import apiClient, { getErrorMessage } from "../../services/apiClient";
import {
  LOYALTY_CONFIG,
  calculateEarnedPoints,
  calculateOrderTotals,
} from "../../config/loyaltyConfig";
import {
  currency,
  getCartName,
} from "../../Components/ProductOptions/productHelpers";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import LocalAtmRoundedIcon from "@mui/icons-material/LocalAtmRounded";
import StarsRoundedIcon from "@mui/icons-material/StarsRounded";
import CardGiftcardRoundedIcon from "@mui/icons-material/CardGiftcardRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import styles from "./Checkout.module.css";

const LAST_ADDRESS_KEY = "fomoLastAddress";

export default function Checkout() {
  const dispatch = useDispatch();
  const items = useSelector((state) => state.cart.items);
  const { user, isLoggedIn } = useSelector((state) => state.auth);
  const loyalty = useSelector((state) => state.products.loyalty) || LOYALTY_CONFIG;
  const site = useSelector((state) => state.products.site);

  const userPoints = Number(user?.points) || 0;
  const deliveryFee = Math.max(0, Number(site?.deliveryFee) || 0);
  const isOrderingOpen = site?.isOrderingOpen !== false;

  const [customerName, setCustomerName] = useState(user?.userName || "");
  const [phone, setPhone] = useState(user?.userPhoneNumber || "");
  const [altPhone, setAltPhone] = useState("");
  const [address, setAddress] = useState(
    user?.address || localStorage.getItem(LAST_ADDRESS_KEY) || "",
  );
  const [notes, setNotes] = useState("");
  const [useFreeOrder, setUseFreeOrder] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [telegramWarning, setTelegramWarning] = useState("");

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0,
  );
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);

  const totals = calculateOrderTotals({
    subtotal,
    deliveryFee,
    isLoggedIn,
    userPoints,
    useFreeOrder,
    config: loyalty,
  });

  const guestPotentialPoints = calculateEarnedPoints(subtotal, loyalty);
  const pointsNeeded = Math.max(0, loyalty.FREE_ORDER_POINTS - userPoints);
  const progressPct = Math.min(
    100,
    Math.round((userPoints / loyalty.FREE_ORDER_POINTS) * 100),
  );

  // Success screen after Express + MongoDB + Telegram order creation
  if (confirmedOrder) {
    return (
      <div className={styles.page}>
        <div className={styles.successCard}>
          <div className={styles.successOrb}>
            <CheckCircleRoundedIcon sx={{ fontSize: 54 }} />
          </div>
          <span className={styles.orderBadge} dir="ltr">
            #{confirmedOrder.orderId}
          </span>
          <h1>تم استلام طلبك بنجاح!</h1>
          <p className={styles.successSub}>
            تم تسجيل طلبك في النظام وإرساله للمطعم. المندوب هيتواصل معاك على{" "}
            <strong dir="ltr">{confirmedOrder.phone}</strong>.
          </p>

          {telegramWarning && (
            <div className={styles.errorBox} role="status">
              <ErrorOutlineRoundedIcon sx={{ fontSize: 20 }} />
              <span>
                تم حفظ الطلب في قاعدة البيانات، لكن تنبيه التليجرام لم يُرسل:{" "}
                {telegramWarning}
              </span>
            </div>
          )}

          <div className={styles.successSummary}>
            <div>
              <span>العنوان</span>
              <strong>{confirmedOrder.address}</strong>
            </div>
            <div>
              <span>طريقة الدفع</span>
              <strong>
                {confirmedOrder.isCompletelyFree
                  ? "مجاني بالكامل بالنقاط (0 جنيه)"
                  : `كاش عند الاستلام — ${confirmedOrder.finalTotal} ${currency}`}
              </strong>
            </div>
            {confirmedOrder.isLoggedIn && (
              <div>
                <span>النقاط</span>
                <strong>
                  {confirmedOrder.pointsRedeemed > 0
                    ? `تم استخدام ${confirmedOrder.pointsRedeemed} نقطة`
                    : `+${confirmedOrder.pointsEarned} نقطة اتضافت لحسابك`}
                  {" • "}رصيدك الحالي: {confirmedOrder.newPointsBalance} نقطة
                </strong>
              </div>
            )}
          </div>

          <div className={styles.successActions}>
            <Link to="/menu" className={styles.primaryBtn}>
              الرجوع للمنيو
            </Link>
            {confirmedOrder.isLoggedIn && (
              <Link to="/acount" className={styles.secondaryBtn}>
                عرض نقاطي وطلباتي
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Empty cart screen
  if (items.length === 0) {
    return (
      <div className={styles.page}>
        <div className={styles.emptyCard}>
          <div className={styles.emptyOrb}>
            <ShoppingBagOutlinedIcon sx={{ fontSize: 44 }} />
          </div>
          <h2>السلة فاضية</h2>
          <p>ضيف أصنافك المفضلة من المنيو الأول وبعدين كمّل بيانات التوصيل.</p>
          <Link to="/menu" className={styles.primaryBtn}>
            تصفح المنيو
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanName = customerName.trim();
    const cleanPhone = phone.replace(/\s+/g, "");
    const cleanAddress = address.trim();

    if (cleanName.length < 2) {
      setErrorMsg("من فضلك اكتب اسمك بالكامل.");
      return;
    }
    if (!/^\d{10,15}$/.test(cleanPhone)) {
      setErrorMsg("من فضلك اكتب رقم تليفون صحيح (أرقام فقط، مثال: 01012345678).");
      return;
    }
    if (cleanAddress.length < 5) {
      setErrorMsg("من فضلك اكتب العنوان بالتفصيل عشان الدليفري يوصلك بسهولة.");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await apiClient.post("/orders", {
        customerName: cleanName,
        phone: cleanPhone,
        altPhone: altPhone.trim(),
        address: cleanAddress,
        notes: notes.trim(),
        useFreeOrder,
        items: items.map((item) => ({
          productId: item.productId || item.id,
          optionLabel: item.optionLabel || null,
          quantity: item.quantity,
        })),
      });

      localStorage.setItem(LAST_ADDRESS_KEY, cleanAddress);

      if (data.user) {
        dispatch(setUserData(data.user));
      }

      dispatch(clearCart());
      setTelegramWarning(data.telegramSent ? "" : data.telegramWarning || "");
      setConfirmedOrder(data.order);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "فشل إرسال الطلب، جرّب تاني."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <Link to="/cart" className={styles.backLink}>
          <ArrowForwardRoundedIcon sx={{ fontSize: 18 }} />
          <span>الرجوع للسلة</span>
        </Link>
        <h1>إتمام الطلب</h1>
        <p>اكتب بيانات التوصيل وهيتبعت طلبك فوراً للمطعم — الدفع كاش للدليفري</p>
      </div>

      {/* Store Closed Banner if admin closed ordering */}
      {!isOrderingOpen && (
        <div className={styles.errorBox} role="alert" style={{ marginBottom: 20 }}>
          <ErrorOutlineRoundedIcon sx={{ fontSize: 22 }} />
          <span>
            {site?.closedMessage || "المطعم مغلق حالياً لاستقبال الطلبات."}
          </span>
        </div>
      )}

      {/* Loyalty Banner (Logged-in vs Guest) */}
      {loyalty.enabled && (isLoggedIn ? (
        <div className={styles.loyaltyCard}>
          <div className={styles.loyaltyTop}>
            <div className={styles.loyaltyTitle}>
              <StarsRoundedIcon sx={{ fontSize: 24, color: "#ffa82e" }} />
              <div>
                <h3>رصيدك الحالي: {userPoints} نقطة</h3>
                <p>
                  {totals.eligibleForFree
                    ? `مبروك! وصلت لـ ${loyalty.FREE_ORDER_POINTS} نقطة وتقدر تطلب أوردر مجاني دلوقتي`
                    : `باقي ${pointsNeeded} نقطة على أوردرك المجاني • هتكسب +${totals.pointsEarned} نقطة من الطلب ده`}
                </p>
              </div>
            </div>
            <span className={styles.pointsTag}>
              {userPoints} / {loyalty.FREE_ORDER_POINTS}
            </span>
          </div>

          <div className={styles.progressTrack}>
            <div
              className={styles.progressFill}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {totals.eligibleForFree && (
            <label className={styles.redeemToggle}>
              <input
                type="checkbox"
                checked={useFreeOrder}
                onChange={(e) => setUseFreeOrder(e.target.checked)}
              />
              <CardGiftcardRoundedIcon sx={{ fontSize: 22, color: "#ffa82e" }} />
              <div className={styles.redeemText}>
                <strong>
                  استخدام {loyalty.FREE_ORDER_POINTS} نقطة لأوردر مجاني
                </strong>
                <span>
                  خصم فوري حتى {loyalty.FREE_ORDER_MAX_EGP} {currency} على
                  الطلب ده
                </span>
              </div>
            </label>
          )}
        </div>
      ) : (
        <div className={styles.guestBanner}>
          <div className={styles.guestInfo}>
            <StarsRoundedIcon sx={{ fontSize: 24, color: "#ffa82e" }} />
            <div>
              <h3>بتطلب كضيف بدون تسجيل (مش هيتحسبلك نقاط)</h3>
              <p>
                لو سجّلت دخولك هتكسب <strong>+{guestPotentialPoints} نقطة</strong>{" "}
                من الطلب ده، ولما توصل لـ {loyalty.FREE_ORDER_POINTS} نقطة
                هتاخد أوردر مجاني!
              </p>
            </div>
          </div>

          <div className={styles.guestActions}>
            <Link
              to="/login"
              state={{ from: "/checkout" }}
              className={styles.guestLoginBtn}
            >
              سجّل دخول واكسب النقاط
            </Link>
            <Link
              to="/register"
              state={{ from: "/checkout" }}
              className={styles.guestRegBtn}
            >
              حساب جديد
            </Link>
          </div>
        </div>
      ))}

      <div className={styles.grid}>
        {/* Delivery Form */}
        <form className={styles.formCard} onSubmit={handleSubmit} noValidate>
          <h2 className={styles.cardHeading}>بيانات التوصيل</h2>

          {errorMsg && (
            <div className={styles.errorBox} role="alert">
              <ErrorOutlineRoundedIcon sx={{ fontSize: 20 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className={styles.formRow}>
            <div className={styles.field}>
              <label htmlFor="chk-name">الاسم بالكامل *</label>
              <input
                id="chk-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="مثال: محمد أحمد"
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="chk-phone">رقم التليفون *</label>
              <input
                id="chk-phone"
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01xxxxxxxxx"
                required
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="chk-alt-phone">رقم تليفون إضافي (اختياري)</label>
            <input
              id="chk-alt-phone"
              type="tel"
              inputMode="numeric"
              value={altPhone}
              onChange={(e) => setAltPhone(e.target.value)}
              placeholder="رقم بديل للتواصل لو الخط مشغول"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="chk-address">العنوان بالتفصيل *</label>
            <textarea
              id="chk-address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="الحي / الشارع / رقم العمارة / الدور / الشقة / أقرب علامة مميزة"
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="chk-notes">ملاحظات على الأوردر (اختياري)</label>
            <textarea
              id="chk-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثلاً: نوع العيش (شامي / فينو / سوري)، بدون مخلل، شطة زيادة..."
            />
          </div>

          {/* Payment Method: Cash on Delivery Only */}
          <div className={styles.paymentBox}>
            <span className={styles.paymentIcon}>
              <LocalAtmRoundedIcon sx={{ fontSize: 26 }} />
            </span>
            <div className={styles.paymentText}>
              <strong>الدفع كاش عند الاستلام (للدليفري)</strong>
              <span>
                {totals.isCompletelyFree
                  ? "أوردرك مجاني بالكامل باستخدام النقاط — 0 جنيه عند الاستلام"
                  : "بتدفع المبلغ نقداً للمندوب وقت استلام الأوردر فقط"}
              </span>
            </div>
            <span className={styles.paymentCheck}>مفعّل</span>
          </div>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting || !isOrderingOpen}
          >
            <SendRoundedIcon sx={{ fontSize: 19 }} />
            <span>
              {!isOrderingOpen
                ? "المطعم مغلق حالياً"
                : submitting
                  ? "جاري إرسال طلبك..."
                  : totals.isCompletelyFree
                    ? "تأكيد الأوردر المجاني الآن"
                    : `تأكيد الطلب — ${totals.finalTotal} ${currency} كاش`}
            </span>
          </button>
        </form>

        {/* Order Summary */}
        <aside className={styles.summaryCard}>
          <h2 className={styles.cardHeading}>
            ملخص الأوردر ({totalQty} أصناف)
          </h2>

          <div className={styles.itemsList}>
            {items.map((item) => (
              <div key={item.cartKey} className={styles.summaryItem}>
                <img src={item.image} alt={item.name} loading="lazy" />
                <div className={styles.summaryItemInfo}>
                  <h4>{getCartName(item)}</h4>
                  <span>
                    {item.quantity} × {item.price} {currency}
                  </span>
                </div>
                <strong>
                  {Number(item.price) * item.quantity} {currency}
                </strong>
              </div>
            ))}
          </div>

          <div className={styles.totalsBlock}>
            <div className={styles.row}>
              <span>المجموع الفرعي</span>
              <strong>
                {totals.subtotal} {currency}
              </strong>
            </div>

            {totals.deliveryFee > 0 && (
              <div className={styles.row}>
                <span>رسوم التوصيل</span>
                <strong>
                  +{totals.deliveryFee} {currency}
                </strong>
              </div>
            )}

            {totals.discount > 0 && (
              <div className={`${styles.row} ${styles.discountRow}`}>
                <span>خصم النقاط ({totals.pointsRedeemed} نقطة)</span>
                <strong>
                  -{totals.discount} {currency}
                </strong>
              </div>
            )}

            <div className={styles.row}>
              <span>طريقة الدفع</span>
              <strong>كاش للدليفري</strong>
            </div>

            <div className={styles.grandTotal}>
              <span>المطلوب عند الاستلام</span>
              <strong>
                {totals.finalTotal} {currency}
              </strong>
            </div>

            {isLoggedIn && totals.pointsEarned > 0 && (
              <div className={styles.earnBadge}>
                <StarsRoundedIcon sx={{ fontSize: 17 }} />
                <span>هتكسب +{totals.pointsEarned} نقطة بعد تأكيد الطلب</span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
