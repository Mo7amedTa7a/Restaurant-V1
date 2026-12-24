import { useEffect, useState } from "react";
import apiClient, { getErrorMessage } from "../../../services/apiClient";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import CardGiftcardRoundedIcon from "@mui/icons-material/CardGiftcardRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import StarsRoundedIcon from "@mui/icons-material/StarsRounded";
import RestaurantMenuRoundedIcon from "@mui/icons-material/RestaurantMenuRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import styles from "../AdminDashboard.module.css";

const STATUS_META = {
  pending: { label: "قيد الانتظار", cls: styles.badgePending },
  preparing: { label: "جاري التجهيز", cls: styles.badgePreparing },
  delivering: { label: "في الطريق", cls: styles.badgeDelivering },
  delivered: { label: "تم التوصيل", cls: styles.badgeDelivered },
  cancelled: { label: "ملغي", cls: styles.badgeCancelled },
};

const fmt = (n) => Number(n || 0).toLocaleString("ar-EG");

export default function OverviewTab({ refreshTick, onNavigateTab, showToast }) {
  const [days, setDays] = useState(14);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiClient
      .get(`/admin/stats?days=${days}`)
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) showToast(getErrorMessage(err, "فشل تحميل الإحصائيات"), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days, refreshTick, showToast]);

  if (loading && !data) {
    return <div className={styles.emptyState}>جاري حساب المبيعات والإحصائيات...</div>;
  }

  if (!data) {
    return (
      <div className={styles.emptyState}>
        تعذّر تحميل الإحصائيات. تأكد من تشغيل سيرفر الباك إند وقاعدة البيانات MongoDB.
      </div>
    );
  }

  const { summary, statusBreakdown, customerSplit, loyaltyStats, dailySeries, topProducts, recentOrders } =
    data;

  const maxDailyRev = Math.max(
    1,
    ...dailySeries.map((d) => Number(d.revenue) || 0),
  );
  const totalSplit =
    (customerSplit.memberOrders || 0) + (customerSplit.guestOrders || 0);
  const memberPct =
    totalSplit > 0 ? Math.round((customerSplit.memberOrders / totalSplit) * 100) : 0;

  return (
    <div>
      {/* Primary Accounting KPIs */}
      <div className={styles.kpiGrid}>
        <div className={`${styles.kpiCard} ${styles.kpiCardAccent}`}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>مبيعات اليوم (كاش)</span>
            <span className={styles.kpiIcon}>
              <PaymentsRoundedIcon sx={{ fontSize: 20 }} />
            </span>
          </div>
          <div className={styles.kpiValue}>{fmt(summary.today.revenue)} جنيه</div>
          <div className={styles.kpiSub}>
            {fmt(summary.today.orders)} طلب اليوم • خصم نقاط: {fmt(summary.today.discount)} ج
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>مبيعات آخر 7 أيام</span>
            <span className={styles.kpiIcon}>
              <TrendingUpRoundedIcon sx={{ fontSize: 20 }} />
            </span>
          </div>
          <div className={styles.kpiValue}>{fmt(summary.week.revenue)} جنيه</div>
          <div className={styles.kpiSub}>
            {fmt(summary.week.orders)} طلب • إجمالي قبل الخصم {fmt(summary.week.subtotal)} ج
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>مبيعات آخر 30 يوم</span>
            <span className={styles.kpiIcon}>
              <ReceiptLongRoundedIcon sx={{ fontSize: 20 }} />
            </span>
          </div>
          <div className={styles.kpiValue}>{fmt(summary.month.revenue)} جنيه</div>
          <div className={styles.kpiSub}>
            {fmt(summary.month.orders)} طلب • توصيل: {fmt(summary.month.deliveryFee)} ج
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>إجمالي المبيعات الكلي</span>
            <span className={styles.kpiIcon}>
              <PaymentsRoundedIcon sx={{ fontSize: 20 }} />
            </span>
          </div>
          <div className={styles.kpiValue}>{fmt(summary.allTime.revenue)} جنيه</div>
          <div className={styles.kpiSub}>
            متوسط الأوردر: {fmt(summary.avgOrderValue)} جنيه • {fmt(summary.allTime.orders)} طلب ناجح
          </div>
        </div>
      </div>

      {/* Secondary Loyalty & Operations KPIs */}
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>العملاء المسجّلين</span>
            <span className={styles.kpiIcon}>
              <PeopleAltRoundedIcon sx={{ fontSize: 20 }} />
            </span>
          </div>
          <div className={styles.kpiValue}>{fmt(loyaltyStats.totalCustomers)}</div>
          <div className={styles.kpiSub}>
            {fmt(loyaltyStats.eligibleForFreeCount)} عميل جاهز لأوردر مجاني الآن
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>النقاط المتداولة حالياً</span>
            <span className={styles.kpiIcon}>
              <StarsRoundedIcon sx={{ fontSize: 20 }} />
            </span>
          </div>
          <div className={styles.kpiValue}>{fmt(loyaltyStats.totalActivePoints)} نقطة</div>
          <div className={styles.kpiSub}>
            مكتسبة: {fmt(loyaltyStats.totalPointsEarned)} • مستبدلة: {fmt(loyaltyStats.totalPointsRedeemed)}
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>قيمة خصومات النقاط</span>
            <span className={styles.kpiIcon}>
              <CardGiftcardRoundedIcon sx={{ fontSize: 20 }} />
            </span>
          </div>
          <div className={styles.kpiValue}>{fmt(loyaltyStats.totalDiscountGiven)} جنيه</div>
          <div className={styles.kpiSub}>
            عدد الأوردرات المستبدلة بالنقاط: {fmt(loyaltyStats.freeOrdersCount)}
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>المنيو وبوت التليجرام</span>
            <span className={styles.kpiIcon}>
              <RestaurantMenuRoundedIcon sx={{ fontSize: 20 }} />
            </span>
          </div>
          <div className={styles.kpiValue}>{fmt(summary.productCount)} صنف</div>
          <div className={styles.kpiSub}>
            {fmt(summary.categoryCount)} أقسام •{" "}
            <SendRoundedIcon sx={{ fontSize: 12, verticalAlign: "middle" }} />{" "}
            {fmt(summary.activeRecipientsCount)} مستلم تليجرام نشط
          </div>
        </div>
      </div>

      {/* Daily Revenue Chart + Status & Customer Breakdown */}
      <div className={styles.twoCol}>
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>منحنى المبيعات اليومية</h2>
              <p className={styles.panelSub}>صافي الكاش اليومي (بدون الطلبات الملغاة)</p>
            </div>
            <div className={styles.filterRow}>
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`${styles.pillBtn} ${days === d ? styles.pillBtnActive : ""}`}
                  onClick={() => setDays(d)}
                >
                  آخر {d} يوم
                </button>
              ))}
            </div>
          </div>

          <div className={styles.chartWrap}>
            {dailySeries.map((day) => {
              const pct = Math.max(
                day.revenue > 0 ? 8 : 2,
                Math.round((day.revenue / maxDailyRev) * 100),
              );
              return (
                <div
                  key={day.date}
                  className={styles.chartCol}
                  title={`${day.label}: ${day.revenue} جنيه (${day.orders} طلب)`}
                >
                  <span className={styles.chartVal}>
                    {day.revenue > 0 ? day.revenue : ""}
                  </span>
                  <div className={styles.chartBarTrack}>
                    <div
                      className={styles.chartBar}
                      style={{ height: `${pct}%`, opacity: day.revenue > 0 ? 1 : 0.25 }}
                    />
                  </div>
                  <span className={styles.chartLabel}>{day.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>توزيع حالات الطلبات</h2>
              <p className={styles.panelSub}>إجمالي {fmt(summary.totalOrdersAll)} طلب</p>
            </div>
            <button
              type="button"
              className={`${styles.btnSecondary} ${styles.btnSmall}`}
              onClick={() => onNavigateTab("orders")}
            >
              إدارة الطلبات
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {Object.entries(STATUS_META).map(([key, meta]) => (
              <div
                key={key}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "9px 12px",
                  borderRadius: 11,
                  background: "rgba(255,255,255,0.03)",
                }}
              >
                <span className={`${styles.badge} ${meta.cls}`}>{meta.label}</span>
                <strong style={{ fontSize: 15 }}>
                  {fmt(statusBreakdown[key])} طلب
                </strong>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 18 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 12.5,
                marginBottom: 6,
                color: "#c9c0b5",
              }}
            >
              <span>أعضاء مسجّلين: {fmt(customerSplit.memberOrders)} ({memberPct}%)</span>
              <span>ضيوف: {fmt(customerSplit.guestOrders)} ({100 - memberPct}%)</span>
            </div>
            <div className={styles.progressTrack}>
              <div className={styles.progressFill} style={{ width: `${memberPct}%` }} />
            </div>
          </div>
        </section>
      </div>

      {/* Top Selling Products + Recent Orders */}
      <div className={styles.twoColEqual}>
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>أكثر الأصناف مبيعاً</h2>
              <p className={styles.panelSub}>مرتبة حسب عدد القطع المباعة والإيراد</p>
            </div>
          </div>

          {topProducts.length === 0 ? (
            <div className={styles.emptyState}>لا توجد مبيعات مسجلة بعد.</div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>الصنف</th>
                    <th>الكمية المباعة</th>
                    <th>إجمالي الإيراد</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((p, idx) => (
                    <tr key={`${p.productId}-${p.name}`}>
                      <td>{idx + 1}</td>
                      <td>
                        <strong>{p.name}</strong>
                      </td>
                      <td>
                        <span className={`${styles.badge} ${styles.badgeAmber}`}>
                          {fmt(p.quantity)} قطعة
                        </span>
                      </td>
                      <td>
                        <strong>{fmt(p.revenue)} جنيه</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>أحدث الطلبات</h2>
              <p className={styles.panelSub}>آخر 6 أوردرات وصلت للموقع</p>
            </div>
            <button
              type="button"
              className={`${styles.btnSecondary} ${styles.btnSmall}`}
              onClick={() => onNavigateTab("orders")}
            >
              عرض الكل
            </button>
          </div>

          {recentOrders.length === 0 ? (
            <div className={styles.emptyState}>لا توجد طلبات حتى الآن.</div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>الطلب</th>
                    <th>العميل</th>
                    <th>الإجمالي</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((ord) => {
                    const meta = STATUS_META[ord.status] || STATUS_META.pending;
                    return (
                      <tr key={ord.orderId}>
                        <td>
                          <strong dir="ltr">#{ord.orderId}</strong>
                          <div style={{ fontSize: 11.5, color: "#9e9488" }}>
                            {ord.createdAt}
                          </div>
                        </td>
                        <td>
                          <div>{ord.customerName}</div>
                          <div style={{ fontSize: 11.5, color: "#9e9488" }} dir="ltr">
                            {ord.phone}
                          </div>
                        </td>
                        <td>
                          <strong>{fmt(ord.finalTotal)} ج</strong>
                          <div style={{ fontSize: 11.5, color: "#9e9488" }}>
                            {ord.itemsCount} أصناف
                          </div>
                        </td>
                        <td>
                          <span className={`${styles.badge} ${meta.cls}`}>
                            {meta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
