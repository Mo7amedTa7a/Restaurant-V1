import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import apiClient, { getErrorMessage } from "../../../services/apiClient";
import { updateLiveSettings } from "../../../features/Products/ProductsSlice";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import CalculateRoundedIcon from "@mui/icons-material/CalculateRounded";
import styles from "../AdminDashboard.module.css";

export default function LoyaltyTab({ refreshTick, showToast }) {
  const dispatch = useDispatch();
  const [form, setForm] = useState({
    enabled: true,
    egpPerPoint: 10,
    freeOrderPoints: 100,
    freeOrderMaxEgp: 150,
    welcomeBonusPoints: 0,
  });
  const [sampleOrder, setSampleOrder] = useState(200);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .get("/admin/settings")
      .then(({ data }) => {
        if (active && data?.loyalty) {
          setForm({
            enabled: data.loyalty.enabled !== false,
            egpPerPoint: Number(data.loyalty.egpPerPoint) || 10,
            freeOrderPoints: Number(data.loyalty.freeOrderPoints) || 100,
            freeOrderMaxEgp: Number(data.loyalty.freeOrderMaxEgp) || 150,
            welcomeBonusPoints: Number(data.loyalty.welcomeBonusPoints) || 0,
          });
        }
      })
      .catch((err) => {
        if (active) showToast(getErrorMessage(err, "فشل تحميل إعدادات النقاط"), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick, showToast]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await apiClient.put("/admin/settings/loyalty", form);
      if (data?.publicLoyalty) {
        dispatch(updateLiveSettings({ loyalty: data.publicLoyalty }));
      }
      showToast("تم حفظ إعدادات نظام النقاط وتطبيقها فوراً على الموقع");
    } catch (err) {
      showToast(getErrorMessage(err, "فشل حفظ إعدادات النقاط"), "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className={styles.emptyState}>جاري تحميل إعدادات النقاط...</div>;
  }

  const egpPerPt = Math.max(1, Number(form.egpPerPoint) || 10);
  const freePts = Math.max(1, Number(form.freeOrderPoints) || 100);
  const freeMax = Math.max(1, Number(form.freeOrderMaxEgp) || 150);
  const earnedOnSample = form.enabled
    ? Math.max(1, Math.floor(sampleOrder / egpPerPt))
    : 0;
  const spendToUnlock = freePts * egpPerPt;
  const effectiveCashbackPct = ((freeMax / spendToUnlock) * 100).toFixed(1);

  return (
    <div className={styles.twoCol}>
      <form className={styles.panel} onSubmit={handleSave}>
        <div className={styles.panelHeader}>
          <div>
            <h2 className={styles.panelTitle}>قواعد برنامج نقاط FOMO</h2>
            <p className={styles.panelSub}>
              أي تعديل هنا بيتطبق فوراً على كل الطلبات والعملاء بدون إعادة تشغيل السيرفر
            </p>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className={styles.toggleRow}>
            <div>
              <strong>تفعيل نظام النقاط</strong>
              <span>عند الإيقاف لن يكتسب أو يستبدل العملاء نقاطاً مؤقتاً</span>
            </div>
            <label className={styles.switch}>
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(e) =>
                  setForm((f) => ({ ...f, enabled: e.target.checked }))
                }
              />
              <span className={styles.slider} />
            </label>
          </div>

          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label>كل كام جنيه = 1 نقطة؟</label>
              <input
                type="number"
                min="1"
                max="1000"
                className={styles.input}
                value={form.egpPerPoint}
                onChange={(e) =>
                  setForm((f) => ({ ...f, egpPerPoint: Number(e.target.value) }))
                }
                required
              />
              <span className={styles.fieldHint}>
                مثال: 10 يعني كل 10 جنيه إنفاق = 1 نقطة
              </span>
            </div>

            <div className={styles.field}>
              <label>عدد النقاط المطلوبة لأوردر مجاني</label>
              <input
                type="number"
                min="1"
                max="100000"
                className={styles.input}
                value={form.freeOrderPoints}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    freeOrderPoints: Number(e.target.value),
                  }))
                }
                required
              />
              <span className={styles.fieldHint}>
                مثال: 100 نقطة لفتح خيار الأوردر المجاني
              </span>
            </div>

            <div className={styles.field}>
              <label>الحد الأقصى لخصم الأوردر المجاني (جنيه)</label>
              <input
                type="number"
                min="1"
                max="10000"
                className={styles.input}
                value={form.freeOrderMaxEgp}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    freeOrderMaxEgp: Number(e.target.value),
                  }))
                }
                required
              />
              <span className={styles.fieldHint}>
                لو الأوردر أقل من الرقم ده يكون 0 جنيه بالكامل
              </span>
            </div>

            <div className={styles.field}>
              <label>نقاط هدية عند إنشاء حساب جديد</label>
              <input
                type="number"
                min="0"
                max="10000"
                className={styles.input}
                value={form.welcomeBonusPoints}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    welcomeBonusPoints: Number(e.target.value),
                  }))
                }
              />
              <span className={styles.fieldHint}>
                اتركها 0 لو مش عايز نقاط ترحيبية مجانية
              </span>
            </div>
          </div>

          <div>
            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={saving}
            >
              <SaveRoundedIcon sx={{ fontSize: 18 }} />
              <span>{saving ? "جاري الحفظ..." : "حفظ إعدادات النقاط"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Live Profit & Loyalty Simulator */}
      <aside className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <h2 className={styles.panelTitle}>
              <CalculateRoundedIcon
                sx={{ fontSize: 20, verticalAlign: "middle", marginLeft: 6, color: "#ffa82e" }}
              />
              محاكي حسبة النقاط والربحية
            </h2>
            <p className={styles.panelSub}>
              اعرف فوراً تأثير الأرقام دي على أرباحك وعملائك
            </p>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className={styles.field}>
            <label>جرّب قيمة أوردر (جنيه): {sampleOrder} ج</label>
            <input
              type="range"
              min="30"
              max="600"
              step="10"
              value={sampleOrder}
              onChange={(e) => setSampleOrder(Number(e.target.value))}
              style={{ accentColor: "#f5820b" }}
            />
          </div>

          <div
            style={{
              padding: 16,
              borderRadius: 14,
              background: "#0f0d0b",
              border: "1px solid rgba(245, 130, 11, 0.28)",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              fontSize: 13.5,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#aba196" }}>النقاط المكتسبة على أوردر بـ {sampleOrder} ج:</span>
              <strong style={{ color: "#ffa82e" }}>+{earnedOnSample} نقطة</strong>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#aba196" }}>إجمالي إنفاق العميل للوصول لأوردر مجاني:</span>
              <strong>{spendToUnlock.toLocaleString("ar-EG")} جنيه</strong>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#aba196" }}>أقصى هدية ياخدها العميل:</span>
              <strong>{freeMax} جنيه</strong>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                paddingTop: 10,
                borderTop: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <span style={{ color: "#aba196" }}>نسبة الخصم الفعلية (Cashback):</span>
              <strong style={{ color: "#86efac", fontSize: 16 }}>
                {form.enabled ? `${effectiveCashbackPct}%` : "موقوف (0%)"}
              </strong>
            </div>
          </div>

          <p style={{ margin: 0, fontSize: 12.5, color: "#9e9488", lineHeight: 1.7 }}>
            نصيحة للمطاعم: نسبة كاش باك بين <strong>8% و 15%</strong> ممتازة لتحفيز
            العملاء يرجعوا يطلبوا تاني مع الحفاظ على هامش ربح قوي.
          </p>
        </div>
      </aside>
    </div>
  );
}
