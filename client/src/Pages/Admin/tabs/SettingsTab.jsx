import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import apiClient, {
  getErrorMessage,
  resolveMediaUrl,
} from "../../../services/apiClient";
import { updateLiveSettings } from "../../../features/Products/ProductsSlice";
import { compressImageToDataUrl } from "../../../utils/compressImage";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import styles from "../AdminDashboard.module.css";

export default function SettingsTab({
  refreshTick,
  onSiteStatusChange,
  showToast,
}) {
  const dispatch = useDispatch();
  const [form, setForm] = useState({
    restaurantName: "FOMO",
    tagline: "أكل بطعم مختلف",
    heroDescription: "",
    heroImage: "",
    heroImagePublicId: "",
    locationBadge: "",
    address: "",
    contactEmail: "",
    phoneNumbers: ["01123660182", "01030442397"],
    workingHours: "",
    deliveryFee: 0,
    isOrderingOpen: true,
    closedMessage: "",
    social: { facebook: "", instagram: "", tiktok: "" },
  });
  const [cloudinaryReady, setCloudinaryReady] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .get("/admin/settings")
      .then(({ data }) => {
        if (!active) return;
        setCloudinaryReady(Boolean(data?.cloudinaryConfigured));
        if (data?.site) {
          setForm({
            ...data.site,
            heroImage: data.site.heroImage || "",
            heroImagePublicId: data.site.heroImagePublicId || "",
            contactEmail: data.site.contactEmail || "",
            phoneNumbers:
              Array.isArray(data.site.phoneNumbers) &&
              data.site.phoneNumbers.length > 0
                ? data.site.phoneNumbers
                : [""],
            social: {
              facebook: data.site.social?.facebook || "",
              instagram: data.site.social?.instagram || "",
              tiktok: data.site.social?.tiktok || "",
            },
          });
        }
      })
      .catch((err) => {
        if (active) showToast(getErrorMessage(err, "فشل تحميل إعدادات الموقع"), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick, showToast]);

  const handleHeroUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, {
        maxWidth: 1600,
        quality: 0.84,
      });
      const { data } = await apiClient.post("/admin/upload", {
        folder: "hero",
        dataUrl,
      });
      setForm((f) => ({
        ...f,
        heroImage: data.url,
        heroImagePublicId: data.publicId || "",
      }));
      showToast("تم رفع صورة الهيرو إلى Cloudinary (اضغط حفظ لتطبيقها)");
    } catch (err) {
      showToast(getErrorMessage(err, "فشل رفع صورة الهيرو إلى Cloudinary"), "error");
    } finally {
      setUploadingHero(false);
      e.target.value = "";
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        phoneNumbers: form.phoneNumbers.map((p) => p.trim()).filter(Boolean),
        deliveryFee: Math.max(0, Number(form.deliveryFee) || 0),
      };
      const { data } = await apiClient.put("/admin/settings/site", payload);
      if (data?.site) {
        dispatch(updateLiveSettings({ site: data.site }));
        onSiteStatusChange?.(data.site.isOrderingOpen !== false);
      }
      showToast("تم حفظ إعدادات الموقع وتحديث الواجهة فوراً");
    } catch (err) {
      showToast(getErrorMessage(err, "فشل حفظ الإعدادات"), "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className={styles.emptyState}>جاري تحميل إعدادات الموقع...</div>;
  }

  return (
    <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Ordering Open / Closed + Delivery Fee */}
      <section className={styles.panel} style={{ marginBottom: 0 }}>
        <div className={styles.panelHeader}>
          <div>
            <h2 className={styles.panelTitle}>حالة استقبال الطلبات والتوصيل والتخزين</h2>
            <p className={styles.panelSub}>
              افتح أو اقفل استقبال الطلبات من الموقع بضغطة واحدة
            </p>
          </div>
          <span
            className={`${styles.badge} ${
              cloudinaryReady ? styles.badgeDelivered : styles.badgePending
            }`}
          >
            {cloudinaryReady
              ? "☁️ Cloudinary متصل وجاهز لرفع الصور"
              : "☁️ أضف بيانات Cloudinary في server/.env"}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className={styles.toggleRow}>
            <div>
              <strong>المطعم مفتوح لاستقبال الطلبات الآن</strong>
              <span>عند الإغلاق سيظهر للعملاء رسالة الإغلاق ولن يتمكنوا من إتمام الطلب</span>
            </div>
            <label className={styles.switch}>
              <input
                type="checkbox"
                checked={form.isOrderingOpen}
                onChange={(e) =>
                  setForm((f) => ({ ...f, isOrderingOpen: e.target.checked }))
                }
              />
              <span className={styles.slider} />
            </label>
          </div>

          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label>رسوم التوصيل الثابتة (جنيه)</label>
              <input
                type="number"
                min="0"
                className={styles.input}
                value={form.deliveryFee}
                onChange={(e) =>
                  setForm((f) => ({ ...f, deliveryFee: Number(e.target.value) }))
                }
              />
              <span className={styles.fieldHint}>
                اكتب 0 لو التوصيل مجاني أو بيتحدد عند التواصل
              </span>
            </div>

            <div className={styles.field}>
              <label>مواعيد العمل</label>
              <input
                type="text"
                className={styles.input}
                value={form.workingHours}
                onChange={(e) =>
                  setForm((f) => ({ ...f, workingHours: e.target.value }))
                }
              />
            </div>

            {!form.isOrderingOpen && (
              <div className={`${styles.field} ${styles.fullSpan}`}>
                <label>رسالة الإغلاق التي تظهر للعملاء</label>
                <input
                  type="text"
                  className={styles.input}
                  value={form.closedMessage}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, closedMessage: e.target.value }))
                  }
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Brand, Hero Image (Cloudinary) & Address */}
      <section className={styles.panel} style={{ marginBottom: 0 }}>
        <div className={styles.panelHeader}>
          <div>
            <h2 className={styles.panelTitle}>بيانات المطعم وصورة الخلفية الرئيسية</h2>
            <p className={styles.panelSub}>تظهر في الصفحة الرئيسية والـ Footer وصفحة اتصل بنا</p>
          </div>
        </div>

        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label>اسم المطعم</label>
            <input
              type="text"
              className={styles.input}
              value={form.restaurantName}
              onChange={(e) =>
                setForm((f) => ({ ...f, restaurantName: e.target.value }))
              }
              required
            />
          </div>

          <div className={styles.field}>
            <label>الشعار (العنوان الرئيسي في الهيرو)</label>
            <input
              type="text"
              className={styles.input}
              value={form.tagline}
              onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
            />
          </div>

          <div className={styles.field}>
            <label>شارة الموقع المختصرة</label>
            <input
              type="text"
              className={styles.input}
              value={form.locationBadge}
              onChange={(e) =>
                setForm((f) => ({ ...f, locationBadge: e.target.value }))
              }
            />
          </div>

          <div className={styles.field}>
            <label>العنوان الكامل</label>
            <input
              type="text"
              className={styles.input}
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>

          <div className={`${styles.field} ${styles.fullSpan}`}>
            <label>الوصف أسفل العنوان الرئيسي</label>
            <textarea
              rows={2}
              className={styles.textarea}
              value={form.heroDescription}
              onChange={(e) =>
                setForm((f) => ({ ...f, heroDescription: e.target.value }))
              }
            />
          </div>

          <div className={`${styles.field} ${styles.fullSpan}`}>
            <label>صورة خلفية الصفحة الرئيسية (Cloudinary)</label>
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              {form.heroImage && (
                <img
                  src={resolveMediaUrl(form.heroImage)}
                  alt="معاينة الهيرو"
                  className={styles.previewImg}
                  style={{ width: 130, height: 80 }}
                />
              )}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                <input
                  type="text"
                  dir="ltr"
                  className={styles.input}
                  placeholder="https://res.cloudinary.com/..."
                  value={form.heroImage}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      heroImage: e.target.value,
                      heroImagePublicId: "",
                    }))
                  }
                />
                <label
                  className={`${styles.btnSecondary} ${styles.btnSmall}`}
                  style={{ alignSelf: "flex-start", cursor: "pointer" }}
                >
                  <CloudUploadRoundedIcon sx={{ fontSize: 17 }} />
                  <span>
                    {uploadingHero
                      ? "جاري الرفع إلى Cloudinary..."
                      : "رفع صورة هيرو جديدة إلى Cloudinary"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    style={{ display: "none" }}
                    onChange={handleHeroUpload}
                    disabled={uploadingHero}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Phones, Email & Social */}
      <section className={styles.panel} style={{ marginBottom: 0 }}>
        <div className={styles.panelHeader}>
          <div>
            <h2 className={styles.panelTitle}>أرقام التواصل والإيميل والسوشيال ميديا</h2>
          </div>
        </div>

        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label>أرقام التليفون</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {form.phoneNumbers.map((num, idx) => (
                <div key={idx} style={{ display: "flex", gap: 8 }}>
                  <input
                    type="tel"
                    dir="ltr"
                    className={styles.input}
                    value={num}
                    onChange={(e) =>
                      setForm((f) => {
                        const next = [...f.phoneNumbers];
                        next[idx] = e.target.value;
                        return { ...f, phoneNumbers: next };
                      })
                    }
                  />
                  {form.phoneNumbers.length > 1 && (
                    <button
                      type="button"
                      className={`${styles.btnDanger} ${styles.btnSmall}`}
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          phoneNumbers: f.phoneNumbers.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                className={`${styles.btnSecondary} ${styles.btnSmall}`}
                style={{ alignSelf: "flex-start" }}
                onClick={() =>
                  setForm((f) => ({ ...f, phoneNumbers: [...f.phoneNumbers, ""] }))
                }
              >
                <AddRoundedIcon sx={{ fontSize: 16 }} />
                <span>إضافة رقم تليفون</span>
              </button>
            </div>

            <div className={styles.field} style={{ marginTop: 12 }}>
              <label>البريد الإلكتروني للتواصل</label>
              <input
                type="email"
                dir="ltr"
                className={styles.input}
                placeholder="email@example.com"
                value={form.contactEmail}
                onChange={(e) =>
                  setForm((f) => ({ ...f, contactEmail: e.target.value }))
                }
              />
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div className={styles.field}>
              <label>رابط فيسبوك</label>
              <input
                type="url"
                dir="ltr"
                className={styles.input}
                placeholder="https://facebook.com/..."
                value={form.social.facebook}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    social: { ...f.social, facebook: e.target.value },
                  }))
                }
              />
            </div>

            <div className={styles.field}>
              <label>رابط إنستجرام</label>
              <input
                type="url"
                dir="ltr"
                className={styles.input}
                placeholder="https://instagram.com/..."
                value={form.social.instagram}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    social: { ...f.social, instagram: e.target.value },
                  }))
                }
              />
            </div>

            <div className={styles.field}>
              <label>رابط تيك توك</label>
              <input
                type="url"
                dir="ltr"
                className={styles.input}
                placeholder="https://tiktok.com/@..."
                value={form.social.tiktok}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    social: { ...f.social, tiktok: e.target.value },
                  }))
                }
              />
            </div>
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <button
            type="submit"
            className={styles.btnPrimary}
            disabled={saving}
          >
            <SaveRoundedIcon sx={{ fontSize: 18 }} />
            <span>{saving ? "جاري الحفظ..." : "حفظ كل إعدادات الموقع"}</span>
          </button>
        </div>
      </section>
    </form>
  );
}
