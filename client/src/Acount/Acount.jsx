import { useEffect, useState } from "react";
import {
  PhoneOutlined,
  LocationOnOutlined,
  Person,
  StarsRounded,
  CardGiftcardRounded,
  ShoppingBagOutlined,
  ArrowBackRounded,
  AdminPanelSettingsRounded,
} from "@mui/icons-material";
import { Link } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import styles from "./AcountComponent.module.css";
import LogoutButton from "../Components/Logout/Logout";
import { fetchCurrentUser } from "../features/auth/AuthSlice";
import apiClient from "../services/apiClient";
import {
  LOYALTY_CONFIG,
  canRedeemFreeOrder,
} from "../config/loyaltyConfig";
import {
  currency,
  getCartName,
} from "../Components/ProductOptions/productHelpers";

export default function AcountComponent() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const loyalty = useSelector((state) => state.products.loyalty) || LOYALTY_CONFIG;
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  useEffect(() => {
    let active = true;
    dispatch(fetchCurrentUser());
    apiClient
      .get("/orders/my")
      .then(({ data }) => {
        if (active) setOrders(Array.isArray(data?.orders) ? data.orders : []);
      })
      .catch(() => {
        if (active) setOrders([]);
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dispatch]);

  const userName = user?.userName || "مستخدم";
  const userPhone = user?.userPhoneNumber || "-";
  const userAddress = user?.address || "غير محدد بعد (يتحفظ تلقائياً مع أول طلب)";
  const points = Number(user?.points) || 0;

  const unlockedFree = canRedeemFreeOrder(points, loyalty);
  const remaining = Math.max(0, loyalty.FREE_ORDER_POINTS - points);
  const progressPct = Math.min(
    100,
    Math.round((points / loyalty.FREE_ORDER_POINTS) * 100),
  );

  return (
    <div className={styles.accountPage}>
      {/* Header */}
      <div className={styles.accountHeader}>
        <h1 className={styles.pageTitle}>حسابي ونقاطي</h1>
        <p className={styles.pageSubtitle}>
          تابع رصيد نقاطك، بياناتك الشخصية، وطلباتك السابقة من FOMO
        </p>
      </div>

      <div className={styles.accountContainer}>
        {/* Sidebar */}
        <div className={styles.sidebar}>
          <div className={styles.profileImage}>
            <Person />
          </div>

          <h2 className={styles.userName}>{userName}</h2>

          <p className={styles.userEmail} dir="ltr">
            {userPhone}
          </p>

          <div className={styles.sidePointsPill}>
            <StarsRounded sx={{ fontSize: 18 }} />
            <span>{points} نقطة</span>
          </div>

          <div className={styles.menu}>
            <button
              type="button"
              className={`${styles.menuItem} ${styles.active}`}
            >
              <Person />
              الملف الشخصي
            </button>

            {user?.role === "admin" && (
              <Link
                to="/admin"
                className={styles.menuItem}
                style={{ color: "#ffa82e", fontWeight: 700 }}
              >
                <AdminPanelSettingsRounded />
                لوحة تحكم الأدمن
              </Link>
            )}

            <Link to="/menu" className={styles.menuItem}>
              <ShoppingBagOutlined />
              اطلب من المنيو
            </Link>

            <LogoutButton />
          </div>
        </div>

        {/* Main Content */}
        <div className={styles.mainContent}>
          {/* Loyalty Points Card */}
          <div className={styles.pointsCard}>
            <div className={styles.pointsHeader}>
              <div>
                <span className={styles.pointsEyebrow}>
                  <StarsRounded sx={{ fontSize: 16 }} />
                  برنامج نقاط FOMO
                </span>
                <h2 className={styles.pointsBig}>
                  {points} <span>نقطة</span>
                </h2>
              </div>

              <div className={styles.rewardBox}>
                <CardGiftcardRounded sx={{ fontSize: 24, color: "#ffa82e" }} />
                <div>
                  <strong>أوردر مجاني</strong>
                  <span>
                    عند {loyalty.FREE_ORDER_POINTS} نقطة (حتى{" "}
                    {loyalty.FREE_ORDER_MAX_EGP} {currency})
                  </span>
                </div>
              </div>
            </div>

            <div className={styles.progressTrack}>
              <div
                className={styles.progressFill}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className={styles.pointsFoot}>
              <span>
                {unlockedFree
                  ? "مبروك! وصلت للهدف وتقدر تستخدم أوردر مجاني في طلبك الجاي"
                  : `باقي ${remaining} نقطة على أوردرك المجاني • كل ${loyalty.EGP_PER_POINT} جنيه = 1 نقطة`}
              </span>

              {unlockedFree && (
                <Link to="/menu" className={styles.redeemNowBtn}>
                  <span>اطلب أوردرك المجاني</span>
                  <ArrowBackRounded sx={{ fontSize: 17 }} />
                </Link>
              )}
            </div>
          </div>

          {/* Personal Information */}
          <div className={styles.infoCard}>
            <div className={styles.cardHeader}>
              <div>
                <h3 className={styles.cardTitle}>البيانات الشخصية</h3>
                <p className={styles.cardSubtitle}>بيانات حسابك الشخصية</p>
              </div>
            </div>

            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <div className={styles.infoIcon}>
                  <Person />
                </div>
                <div>
                  <span className={styles.infoLabel}>الاسم بالكامل</span>
                  <strong className={styles.infoValue}>{userName}</strong>
                </div>
              </div>

              <div className={styles.infoItem}>
                <div className={styles.infoIcon}>
                  <PhoneOutlined />
                </div>
                <div>
                  <span className={styles.infoLabel}>رقم التليفون</span>
                  <strong className={styles.infoValue} dir="ltr">
                    {userPhone}
                  </strong>
                </div>
              </div>

              <div className={`${styles.infoItem} ${styles.fullSpan}`}>
                <div className={styles.infoIcon}>
                  <LocationOnOutlined />
                </div>
                <div>
                  <span className={styles.infoLabel}>آخر عنوان توصيل</span>
                  <strong className={styles.infoValue}>{userAddress}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Real MongoDB Order History */}
          <div className={styles.infoCard}>
            <div className={styles.cardHeader}>
              <div>
                <h3 className={styles.cardTitle}>
                  طلباتي السابقة ({orders.length})
                </h3>
                <p className={styles.cardSubtitle}>
                  سجل طلباتك والنقاط المكتسبة أو المستبدلة
                </p>
              </div>
            </div>

            {ordersLoading ? (
              <div className={styles.emptyOrders}>
                <p>جاري تحميل طلباتك...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className={styles.emptyOrders}>
                <p>لسه ما طلبتش أي أوردر من حسابك.</p>
                <Link to="/menu" className={styles.startOrderBtn}>
                  اطلب أول أوردر واكسب نقاط
                </Link>
              </div>
            ) : (
              <div className={styles.ordersList}>
                {orders.map((ord) => (
                  <div key={ord.orderId} className={styles.orderRow}>
                    <div className={styles.orderTop}>
                      <div>
                        <strong className={styles.orderId} dir="ltr">
                          #{ord.orderId}
                        </strong>
                        <span className={styles.orderDate}>{ord.createdAt}</span>
                      </div>

                      <div className={styles.orderBadges}>
                        <span className={styles.orderPrice}>
                          {ord.isCompletelyFree
                            ? "مجاني بالنقاط"
                            : `${ord.finalTotal} ${currency}`}
                        </span>
                        {ord.pointsEarned > 0 && (
                          <span className={styles.ptsEarned}>
                            +{ord.pointsEarned} نقطة
                          </span>
                        )}
                        {ord.pointsRedeemed > 0 && (
                          <span className={styles.ptsUsed}>
                            -{ord.pointsRedeemed} نقطة
                          </span>
                        )}
                      </div>
                    </div>

                    <p className={styles.orderItemsText}>
                      {(ord.items || [])
                        .map((i) => `${getCartName(i)} ×${i.quantity}`)
                        .join(" • ")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
