import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import apiClient, { getErrorMessage } from "../../../services/apiClient";
import { LOYALTY_CONFIG } from "../../../config/loyaltyConfig";
import StarsRoundedIcon from "@mui/icons-material/StarsRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import styles from "../AdminDashboard.module.css";

const fmt = (n) => Number(n || 0).toLocaleString("ar-EG");

export default function CustomersTab({ refreshTick, showToast }) {
  const currentUser = useSelector((state) => state.auth.user);
  const loyalty = useSelector((state) => state.products.loyalty) || LOYALTY_CONFIG;

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("points");

  // Adjust points modal
  const [pointsTarget, setPointsTarget] = useState(null);
  const [mode, setMode] = useState("add");
  const [amount, setAmount] = useState("10");
  const [reason, setReason] = useState("");
  const [savingPts, setSavingPts] = useState(false);

  // Customer details modal
  const [detailData, setDetailData] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ sort: sortBy });
      if (search.trim()) params.set("search", search.trim());
      const { data } = await apiClient.get(`/admin/customers?${params.toString()}`);
      setCustomers(data.customers || []);
    } catch (err) {
      showToast(getErrorMessage(err, "فشل تحميل قائمة العملاء"), "error");
    } finally {
      setLoading(false);
    }
  }, [search, sortBy, showToast]);

  useEffect(() => {
    const t = setTimeout(loadCustomers, 180);
    return () => clearTimeout(t);
  }, [loadCustomers, refreshTick]);

  const openPointsModal = (cust) => {
    setPointsTarget(cust);
    setMode("add");
    setAmount("10");
    setReason("");
  };

  const previewNewPoints = () => {
    if (!pointsTarget) return 0;
    const cur = Number(pointsTarget.points) || 0;
    const val = Math.max(0, Math.floor(Number(amount) || 0));
    if (mode === "add") return cur + val;
    if (mode === "subtract") return Math.max(0, cur - val);
    return val;
  };

  const handleSavePoints = async (e) => {
    e.preventDefault();
    if (!pointsTarget) return;
    setSavingPts(true);
    try {
      const { data } = await apiClient.patch(
        `/admin/customers/${pointsTarget.id}/points`,
        {
          mode,
          amount: Number(amount) || 0,
          reason: reason.trim() || "تعديل من لوحة التحكم",
        },
      );
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === pointsTarget.id ? { ...c, points: data.customer.points } : c,
        ),
      );
      showToast(
        `تم تحديث نقاط ${pointsTarget.name} إلى ${data.customer.points} نقطة`,
      );
      setPointsTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err, "فشل تعديل النقاط"), "error");
    } finally {
      setSavingPts(false);
    }
  };

  const openDetails = async (cust) => {
    setLoadingDetail(true);
    setDetailData({ customer: cust, orders: [] });
    try {
      const { data } = await apiClient.get(`/admin/customers/${cust.id}`);
      setDetailData(data);
    } catch (err) {
      showToast(getErrorMessage(err, "فشل تحميل سجل العميل"), "error");
      setDetailData(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleToggleRole = async (cust) => {
    const nextRole = cust.role === "admin" ? "customer" : "admin";
    const msg =
      nextRole === "admin"
        ? `ترقية "${cust.name}" إلى مدير (أدمن) للوحة التحكم؟`
        : `إلغاء صلاحية الأدمن عن "${cust.name}"؟`;
    if (!window.confirm(msg)) return;
    try {
      await apiClient.patch(`/admin/customers/${cust.id}/role`, {
        role: nextRole,
      });
      setCustomers((prev) =>
        prev.map((c) => (c.id === cust.id ? { ...c, role: nextRole } : c)),
      );
      showToast(`تم تحديث صلاحية ${cust.name}`);
    } catch (err) {
      showToast(getErrorMessage(err, "فشل تعديل الصلاحية"), "error");
    }
  };

  const handleDeleteCustomer = async (cust) => {
    if (!window.confirm(`هل أنت متأكد من حذف حساب "${cust.name}"؟`)) return;
    try {
      await apiClient.delete(`/admin/customers/${cust.id}`);
      setCustomers((prev) => prev.filter((c) => c.id !== cust.id));
      showToast(`تم حذف الحساب "${cust.name}"`);
    } catch (err) {
      showToast(getErrorMessage(err, "فشل حذف الحساب"), "error");
    }
  };

  const totalPointsAll = customers.reduce((s, c) => s + (c.points || 0), 0);
  const eligibleCount = customers.filter(
    (c) => (c.points || 0) >= loyalty.FREE_ORDER_POINTS,
  ).length;

  return (
    <div>
      {/* Mini Summary */}
      <div className={styles.kpiGrid} style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>إجمالي الحسابات المسجّلة</span>
          <div className={styles.kpiValue}>{fmt(customers.length)}</div>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>مجموع نقاط كل العملاء</span>
          <div className={styles.kpiValue}>{fmt(totalPointsAll)} نقطة</div>
        </div>
        <div className={`${styles.kpiCard} ${styles.kpiCardAccent}`}>
          <span className={styles.kpiLabel}>عملاء جاهزين لأوردر مجاني</span>
          <div className={styles.kpiValue}>{fmt(eligibleCount)} عميل</div>
          <span className={styles.kpiSub}>
            وصلوا لـ {loyalty.FREE_ORDER_POINTS} نقطة أو أكثر
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <div className={styles.filterRow}>
            <span style={{ fontSize: 12.5, color: "#9e9488" }}>ترتيب حسب:</span>
            {[
              { id: "points", label: "الأعلى نقاطاً" },
              { id: "spent", label: "الأكثر إنفاقاً" },
              { id: "orders", label: "الأكثر طلباً" },
              { id: "newest", label: "الأحدث تسجيلاً" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                className={`${styles.pillBtn} ${
                  sortBy === s.id ? styles.pillBtnActive : ""
                }`}
                onClick={() => setSortBy(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            className={`${styles.input} ${styles.searchInput}`}
            placeholder="بحث بالاسم أو التليفون..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className={styles.emptyState}>جاري تحميل العملاء...</div>
        ) : customers.length === 0 ? (
          <div className={styles.emptyState}>لا يوجد عملاء مطابقين للبحث.</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>العميل</th>
                  <th>التليفون</th>
                  <th>رصيد النقاط</th>
                  <th>الطلبات</th>
                  <th>إجمالي الإنفاق</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => {
                  const pct = Math.min(
                    100,
                    Math.round((c.points / loyalty.FREE_ORDER_POINTS) * 100),
                  );
                  const isSelf = currentUser?.id === c.id;
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <strong>{c.name}</strong>
                          {c.role === "admin" && (
                            <span className={`${styles.badge} ${styles.badgeAmber}`}>
                              أدمن
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11.5, color: "#9e9488" }}>
                          {c.address || `مسجّل منذ ${c.createdAt}`}
                        </div>
                      </td>
                      <td dir="ltr" style={{ fontWeight: 700 }}>
                        {c.phone}
                      </td>
                      <td style={{ minWidth: 150 }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 13,
                            marginBottom: 4,
                          }}
                        >
                          <strong style={{ color: "#ffa82e" }}>
                            {fmt(c.points)} نقطة
                          </strong>
                          <span style={{ fontSize: 11.5, color: "#9e9488" }}>
                            {pct}%
                          </span>
                        </div>
                        <div className={styles.progressTrack}>
                          <div
                            className={styles.progressFill}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td>{fmt(c.ordersCount)} طلب</td>
                      <td>
                        <strong>{fmt(c.totalSpent)} جنيه</strong>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className={`${styles.btnPrimary} ${styles.btnSmall}`}
                            onClick={() => openPointsModal(c)}
                          >
                            <StarsRoundedIcon sx={{ fontSize: 15 }} />
                            <span>تعديل النقاط</span>
                          </button>

                          <button
                            type="button"
                            className={`${styles.btnSecondary} ${styles.btnSmall}`}
                            onClick={() => openDetails(c)}
                            title="عرض الطلبات وسجل النقاط"
                          >
                            <VisibilityRoundedIcon sx={{ fontSize: 15 }} />
                          </button>

                          {!isSelf && (
                            <>
                              <button
                                type="button"
                                className={`${styles.btnSecondary} ${styles.btnSmall}`}
                                onClick={() => handleToggleRole(c)}
                                title={
                                  c.role === "admin"
                                    ? "إزالة صلاحية الأدمن"
                                    : "ترقية إلى أدمن"
                                }
                              >
                                <AdminPanelSettingsRoundedIcon sx={{ fontSize: 15 }} />
                              </button>
                              <button
                                type="button"
                                className={`${styles.btnDanger} ${styles.btnSmall}`}
                                onClick={() => handleDeleteCustomer(c)}
                                title="حذف الحساب"
                              >
                                <DeleteOutlineRoundedIcon sx={{ fontSize: 15 }} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Adjust Points Modal */}
      {pointsTarget && (
        <div
          className={styles.modalBackdrop}
          onClick={() => setPointsTarget(null)}
        >
          <div
            className={styles.modalCard}
            style={{ maxWidth: 480 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3>تعديل نقاط العميل: {pointsTarget.name}</h3>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setPointsTarget(null)}
              >
                <CloseRoundedIcon sx={{ fontSize: 19 }} />
              </button>
            </div>

            <form
              onSubmit={handleSavePoints}
              style={{ display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "12px 14px",
                  borderRadius: 12,
                  background: "rgba(245, 130, 11, 0.1)",
                  border: "1px solid rgba(245, 130, 11, 0.3)",
                }}
              >
                <div>
                  <span style={{ fontSize: 12, color: "#bfb6aa", display: "block" }}>
                    الرصيد الحالي
                  </span>
                  <strong style={{ fontSize: 18 }}>
                    {fmt(pointsTarget.points)} نقطة
                  </strong>
                </div>
                <div style={{ textAlign: "left" }}>
                  <span style={{ fontSize: 12, color: "#bfb6aa", display: "block" }}>
                    الرصيد بعد التعديل
                  </span>
                  <strong style={{ fontSize: 18, color: "#ffa82e" }}>
                    {fmt(previewNewPoints())} نقطة
                  </strong>
                </div>
              </div>

              <div className={styles.filterRow}>
                {[
                  { id: "add", label: "+ إضافة نقاط" },
                  { id: "subtract", label: "- خصم نقاط" },
                  { id: "set", label: "= تعيين رصيد محدد" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`${styles.pillBtn} ${
                      mode === m.id ? styles.pillBtnActive : ""
                    }`}
                    onClick={() => setMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className={styles.field}>
                <label>عدد النقاط</label>
                <input
                  type="number"
                  min="0"
                  max="100000"
                  className={styles.input}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
                <div className={styles.filterRow} style={{ marginTop: 4 }}>
                  {[10, 25, 50, 100].map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={styles.pillBtn}
                      style={{ padding: "4px 10px", fontSize: 12 }}
                      onClick={() => setAmount(String(v))}
                    >
                      {v} نقطة
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.field}>
                <label>سبب التعديل (اختياري)</label>
                <input
                  type="text"
                  className={styles.input}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="مثال: هدية عميل مميز / تعويض تأخير / تصفية نقاط"
                />
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => setPointsTarget(null)}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className={styles.btnPrimary}
                  disabled={savingPts}
                >
                  {savingPts ? "جاري الحفظ..." : "تأكيد تعديل النقاط"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Details & History Modal */}
      {detailData && (
        <div
          className={styles.modalBackdrop}
          onClick={() => setDetailData(null)}
        >
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>سجل العميل: {detailData.customer?.name}</h3>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setDetailData(null)}
              >
                <CloseRoundedIcon sx={{ fontSize: 19 }} />
              </button>
            </div>

            {loadingDetail ? (
              <div className={styles.emptyState}>جاري التحميل...</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <h4 style={{ margin: "0 0 8px", fontSize: 14.5, color: "#ffa82e" }}>
                    سجل حركة النقاط ({detailData.customer?.pointsHistory?.length || 0})
                  </h4>
                  {(detailData.customer?.pointsHistory || []).length === 0 ? (
                    <div style={{ fontSize: 13, color: "#9e9488" }}>
                      لا توجد حركات نقاط مسجلة بعد.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {detailData.customer.pointsHistory.slice(0, 12).map((h, i) => (
                        <div
                          key={i}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            padding: "8px 10px",
                            borderRadius: 9,
                            background: "rgba(255,255,255,0.03)",
                            fontSize: 12.5,
                          }}
                        >
                          <div>
                            <strong>{h.reason || "تحديث نقاط"}</strong>
                            <div style={{ fontSize: 11, color: "#9e9488" }}>
                              {h.createdAtFormatted}
                              {h.byAdmin ? " • بواسطة الأدمن" : ""}
                            </div>
                          </div>
                          <div style={{ textAlign: "left" }}>
                            <strong
                              style={{
                                color: h.delta >= 0 ? "#86efac" : "#fca5a5",
                              }}
                            >
                              {h.delta >= 0 ? `+${h.delta}` : h.delta}
                            </strong>
                            <div style={{ fontSize: 11, color: "#9e9488" }}>
                              الرصيد: {h.balanceAfter}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 style={{ margin: "0 0 8px", fontSize: 14.5, color: "#ffa82e" }}>
                    آخر طلبات العميل ({detailData.orders?.length || 0})
                  </h4>
                  {(detailData.orders || []).length === 0 ? (
                    <div style={{ fontSize: 13, color: "#9e9488" }}>
                      لم يطلب العميل أي أوردر بعد.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {detailData.orders.map((o) => (
                        <div
                          key={o.orderId}
                          style={{
                            padding: "10px 12px",
                            borderRadius: 10,
                            background: "rgba(255,255,255,0.03)",
                            fontSize: 13,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              marginBottom: 4,
                            }}
                          >
                            <strong dir="ltr">#{o.orderId}</strong>
                            <strong>{o.finalTotal} جنيه</strong>
                          </div>
                          <div style={{ fontSize: 12, color: "#9e9488" }}>
                            {o.createdAt} •{" "}
                            {(o.items || [])
                              .map((it) => `${it.name} ×${it.quantity}`)
                              .join("، ")}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
