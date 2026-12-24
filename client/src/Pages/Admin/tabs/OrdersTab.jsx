import { useCallback, useEffect, useState } from "react";
import apiClient, { getErrorMessage } from "../../../services/apiClient";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import CallRoundedIcon from "@mui/icons-material/CallRounded";
import styles from "../AdminDashboard.module.css";

const STATUSES = [
  { id: "all", label: "الكل" },
  { id: "pending", label: "قيد الانتظار", cls: styles.badgePending },
  { id: "preparing", label: "جاري التجهيز", cls: styles.badgePreparing },
  { id: "delivering", label: "في الطريق", cls: styles.badgeDelivering },
  { id: "delivered", label: "تم التوصيل", cls: styles.badgeDelivered },
  { id: "cancelled", label: "ملغي", cls: styles.badgeCancelled },
];

export default function OrdersTab({ refreshTick, onOrderChanged, showToast }) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());
      const { data } = await apiClient.get(`/admin/orders?${params.toString()}`);
      setOrders(data.orders || []);
    } catch (err) {
      showToast(getErrorMessage(err, "فشل تحميل الطلبات"), "error");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, showToast]);

  useEffect(() => {
    const t = setTimeout(loadOrders, 180);
    return () => clearTimeout(t);
  }, [loadOrders, refreshTick]);

  const handleStatusChange = async (orderId, newStatus) => {
    setBusyId(orderId);
    try {
      await apiClient.patch(`/admin/orders/${orderId}/status`, { status: newStatus });
      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? { ...o, status: newStatus } : o)),
      );
      showToast(`تم تحديث حالة الطلب #${orderId}`);
      onOrderChanged?.();
    } catch (err) {
      showToast(getErrorMessage(err, "فشل تحديث حالة الطلب"), "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleResendTelegram = async (orderId) => {
    setBusyId(`tg-${orderId}`);
    try {
      const { data } = await apiClient.post(
        `/admin/orders/${orderId}/resend-telegram`,
      );
      if (data.ok) {
        showToast(
          `تم إرسال الطلب #${orderId} إلى ${data.sentCount} مستلم على تليجرام`,
        );
        loadOrders();
      } else {
        showToast(data.error || "فشل الإرسال لبوت التليجرام", "error");
      }
    } catch (err) {
      showToast(getErrorMessage(err, "فشل إعادة الإرسال"), "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm(`هل أنت متأكد من حذف الطلب #${orderId} نهائياً؟`)) return;
    setBusyId(`del-${orderId}`);
    try {
      await apiClient.delete(`/admin/orders/${orderId}`);
      setOrders((prev) => prev.filter((o) => o.orderId !== orderId));
      showToast(`تم حذف الطلب #${orderId}`);
      onOrderChanged?.();
    } catch (err) {
      showToast(getErrorMessage(err, "فشل حذف الطلب"), "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className={styles.panel}>
        <div className={styles.panelHeader} style={{ marginBottom: 0 }}>
          <div className={styles.filterRow}>
            {STATUSES.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`${styles.pillBtn} ${
                  statusFilter === s.id ? styles.pillBtnActive : ""
                }`}
                onClick={() => setStatusFilter(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            className={`${styles.input} ${styles.searchInput}`}
            placeholder="بحث برقم الطلب، الاسم، التليفون..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className={styles.emptyState}>جاري تحميل الطلبات...</div>
      ) : orders.length === 0 ? (
        <div className={styles.panel}>
          <div className={styles.emptyState}>لا توجد طلبات مطابقة للبحث.</div>
        </div>
      ) : (
        orders.map((ord) => {
          const statusMeta =
            STATUSES.find((s) => s.id === ord.status) || STATUSES[1];
          return (
            <article key={ord.orderId} className={styles.orderCard}>
              <div className={styles.orderCardTop}>
                <div className={styles.orderMeta}>
                  <span className={styles.orderIdTag} dir="ltr">
                    #{ord.orderId}
                  </span>
                  <span className={`${styles.badge} ${statusMeta.cls}`}>
                    {statusMeta.label}
                  </span>
                  <span
                    className={`${styles.badge} ${
                      ord.isGuest ? styles.badgeMuted : styles.badgeAmber
                    }`}
                  >
                    {ord.isGuest ? "ضيف" : "عضو مسجّل"}
                  </span>
                  <span style={{ fontSize: 12, color: "#9e9488" }}>
                    {ord.createdAtFormatted}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <strong style={{ fontSize: 17, color: "#ffa82e" }}>
                    {ord.isCompletelyFree
                      ? "مجاني بالنقاط (0 ج)"
                      : `${ord.finalTotal} جنيه كاش`}
                  </strong>
                </div>
              </div>

              <div className={styles.orderGrid}>
                <div className={styles.orderDetailList}>
                  <div>
                    <strong>العميل:</strong> {ord.customerName}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <strong>التليفون:</strong>
                    <a
                      href={`tel:${ord.phone}`}
                      dir="ltr"
                      style={{
                        color: "#ffa82e",
                        textDecoration: "none",
                        fontWeight: 700,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <CallRoundedIcon sx={{ fontSize: 14 }} />
                      {ord.phone}
                    </a>
                    {ord.altPhone && (
                      <span dir="ltr" style={{ color: "#9e9488" }}>
                        / {ord.altPhone}
                      </span>
                    )}
                  </div>
                  <div>
                    <strong>العنوان:</strong> {ord.address}
                  </div>
                  {ord.notes && (
                    <div style={{ color: "#fcd34d" }}>
                      <strong>ملاحظات:</strong> {ord.notes}
                    </div>
                  )}
                  <div style={{ fontSize: 12, color: "#9e9488" }}>
                    المجموع الفرعي: {ord.subtotal} ج
                    {ord.deliveryFee > 0 ? ` • توصيل: +${ord.deliveryFee} ج` : ""}
                    {ord.discount > 0
                      ? ` • خصم نقاط (${ord.pointsRedeemed}): -${ord.discount} ج`
                      : ""}
                    {ord.pointsEarned > 0
                      ? ` • نقاط مكتسبة: +${ord.pointsEarned}`
                      : ""}
                  </div>
                </div>

                <div className={styles.orderItemsBox}>
                  {(ord.items || []).map((item, idx) => (
                    <div key={idx} className={styles.orderItemLine}>
                      <span>
                        {item.name}
                        {item.optionLabel ? ` (${item.optionLabel})` : ""} ×{" "}
                        <strong>{item.quantity}</strong>
                      </span>
                      <strong>{item.lineTotal} ج</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className={styles.orderActions}>
                <div className={styles.filterRow}>
                  <span style={{ fontSize: 12.5, color: "#9e9488" }}>
                    تغيير الحالة:
                  </span>
                  {STATUSES.filter((s) => s.id !== "all").map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      disabled={busyId === ord.orderId || ord.status === s.id}
                      className={`${styles.pillBtn} ${
                        ord.status === s.id ? styles.pillBtnActive : ""
                      }`}
                      style={{ padding: "5px 10px", fontSize: 12 }}
                      onClick={() => handleStatusChange(ord.orderId, s.id)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className={`${styles.btnSecondary} ${styles.btnSmall}`}
                    disabled={busyId === `tg-${ord.orderId}`}
                    onClick={() => handleResendTelegram(ord.orderId)}
                  >
                    <SendRoundedIcon sx={{ fontSize: 15 }} />
                    <span>
                      {ord.telegramSent
                        ? `إعادة إرسال تليجرام (${ord.telegramRecipientsCount || 1})`
                        : "إرسال لتليجرام"}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`${styles.btnDanger} ${styles.btnSmall}`}
                    disabled={busyId === `del-${ord.orderId}`}
                    onClick={() => handleDeleteOrder(ord.orderId)}
                  >
                    <DeleteOutlineRoundedIcon sx={{ fontSize: 15 }} />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
