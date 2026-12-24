import { useCallback, useEffect, useState } from "react";
import apiClient, { getErrorMessage } from "../../../services/apiClient";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import RadarRoundedIcon from "@mui/icons-material/RadarRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import KeyRoundedIcon from "@mui/icons-material/KeyRounded";
import styles from "../AdminDashboard.module.css";

export default function TelegramTab({ refreshTick, showToast }) {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  // Manual add form
  const [name, setName] = useState("");
  const [chatId, setChatId] = useState("");
  const [roleLabel, setRoleLabel] = useState("الكاشير");
  const [adding, setAdding] = useState(false);

  // Auto-discover state
  const [discovering, setDiscovering] = useState(false);
  const [discovered, setDiscovered] = useState(null);

  // Test & token state
  const [testingId, setTestingId] = useState(null);
  const [showTokenBox, setShowTokenBox] = useState(false);
  const [newToken, setNewToken] = useState("");
  const [savingToken, setSavingToken] = useState(false);

  const loadTelegram = useCallback(async () => {
    try {
      const { data } = await apiClient.get("/admin/telegram");
      setInfo(data);
    } catch (err) {
      showToast(getErrorMessage(err, "فشل تحميل بيانات بوت التليجرام"), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    apiClient
      .get("/admin/telegram")
      .then(({ data }) => {
        if (active) setInfo(data);
      })
      .catch((err) => {
        if (active) {
          showToast(getErrorMessage(err, "فشل تحميل بيانات بوت التليجرام"), "error");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick, showToast]);

  const handleDiscover = async () => {
    setDiscovering(true);
    try {
      const { data } = await apiClient.get("/admin/telegram/discover");
      if (!data.ok) {
        showToast(data.error || "تعذّر قراءة رسائل البوت", "error");
        setDiscovered([]);
      } else {
        setDiscovered(data.chats || []);
        if ((data.chats || []).length === 0) {
          showToast(
            "مفيش رسائل جديدة. خلي الشخص الجديد يفتح البوت ويضغط Start الأول.",
            "error",
          );
        } else {
          showToast(`تم اكتشاف ${data.chats.length} محادثة مع البوت`);
        }
      }
    } catch (err) {
      showToast(getErrorMessage(err, "فشل البحث عن المحادثات"), "error");
    } finally {
      setDiscovering(false);
    }
  };

  const handleAddRecipient = async (payload) => {
    setAdding(true);
    try {
      await apiClient.post("/admin/telegram/recipients", payload);
      showToast(`تمت إضافة "${payload.name}" لقائمة مستلمي التليجرام`);
      setName("");
      setChatId("");
      await loadTelegram();
      if (discovered) {
        setDiscovered((prev) =>
          (prev || []).map((c) =>
            c.chatId === payload.chatId ? { ...c, alreadyAdded: true } : c,
          ),
        );
      }
    } catch (err) {
      showToast(getErrorMessage(err, "فشل إضافة المستلم"), "error");
    } finally {
      setAdding(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    handleAddRecipient({ name, chatId, roleLabel });
  };

  const handleToggleActive = async (rec) => {
    try {
      await apiClient.patch(`/admin/telegram/recipients/${rec.id}`, {
        active: !rec.active,
      });
      setInfo((prev) => ({
        ...prev,
        recipients: prev.recipients.map((r) =>
          r.id === rec.id ? { ...r, active: !rec.active } : r,
        ),
      }));
      showToast(
        rec.active
          ? `تم إيقاف إرسال الطلبات مؤقتاً لـ ${rec.name}`
          : `تم تفعيل الإرسال لـ ${rec.name}`,
      );
    } catch (err) {
      showToast(getErrorMessage(err, "فشل تحديث حالة المستلم"), "error");
    }
  };

  const handleDeleteRecipient = async (rec) => {
    if (!window.confirm(`حذف "${rec.name}" من قائمة مستلمي التليجرام؟`)) return;
    try {
      await apiClient.delete(`/admin/telegram/recipients/${rec.id}`);
      setInfo((prev) => ({
        ...prev,
        recipients: prev.recipients.filter((r) => r.id !== rec.id),
      }));
      showToast(`تم حذف "${rec.name}"`);
    } catch (err) {
      showToast(getErrorMessage(err, "فشل حذف المستلم"), "error");
    }
  };

  const handleTest = async (rec = null) => {
    setTestingId(rec ? rec.id : "all");
    try {
      const { data } = await apiClient.post(
        "/admin/telegram/test",
        rec ? { chatId: rec.chatId, name: rec.name } : {},
      );
      if (data.ok) {
        showToast(
          rec
            ? `تم إرسال رسالة تجريبية بنجاح إلى ${rec.name}`
            : `تم إرسال رسالة تجريبية إلى ${data.sentCount} من ${data.total} مستلم`,
        );
      } else {
        showToast(data.error || "فشل الإرسال التجريبي", "error");
      }
    } catch (err) {
      showToast(getErrorMessage(err, "فشل الإرسال التجريبي"), "error");
    } finally {
      setTestingId(null);
    }
  };

  const handleSaveToken = async (e) => {
    e.preventDefault();
    setSavingToken(true);
    try {
      await apiClient.put("/admin/telegram/token", { botToken: newToken });
      showToast("تم تحديث توكن بوت التليجرام");
      setNewToken("");
      setShowTokenBox(false);
      loadTelegram();
    } catch (err) {
      showToast(getErrorMessage(err, "فشل تحديث التوكن"), "error");
    } finally {
      setSavingToken(false);
    }
  };

  const copyText = (txt) => {
    navigator.clipboard?.writeText(txt);
    showToast("تم النسخ بنجاح");
  };

  if (loading && !info) {
    return <div className={styles.emptyState}>جاري تحميل إعدادات بوت التليجرام...</div>;
  }

  const recipients = info?.recipients || [];
  const activeCount = recipients.filter((r) => r.active).length;

  return (
    <div>
      {/* Bot Connection Header */}
      <div className={styles.panel}>
        <div className={styles.panelHeader} style={{ marginBottom: 0 }}>
          <div>
            <h2 className={styles.panelTitle}>
              حالة البوت:{" "}
              {info?.bot ? (
                <span style={{ color: "#86efac" }}>
                  متصل ({info.bot.name} — @{info.bot.username})
                </span>
              ) : info?.hasBotToken ? (
                <span style={{ color: "#fcd34d" }}>التوكن مضاف (تحقق من الاتصال)</span>
              ) : (
                <span style={{ color: "#fca5a5" }}>غير مربوط بعد</span>
              )}
            </h2>
            <p className={styles.panelSub}>
              أي طلب جديد من الموقع بيتبعت فوراً لكل الأشخاص النشطين في القائمة ({activeCount}{" "}
              مستلم نشط الآن)
              {info?.maskedToken ? ` • التوكن: ${info.maskedToken}` : ""}
            </p>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {info?.bot?.link && (
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => copyText(info.bot.link)}
              >
                <ContentCopyRoundedIcon sx={{ fontSize: 16 }} />
                <span>نسخ رابط البوت للموظفين</span>
              </button>
            )}

            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => setShowTokenBox((v) => !v)}
            >
              <KeyRoundedIcon sx={{ fontSize: 16 }} />
              <span>تغيير التوكن</span>
            </button>

            <button
              type="button"
              className={styles.btnPrimary}
              disabled={testingId === "all" || activeCount === 0}
              onClick={() => handleTest(null)}
            >
              <SendRoundedIcon sx={{ fontSize: 16 }} />
              <span>
                {testingId === "all" ? "جاري الإرسال..." : "اختبار الإرسال للجميع"}
              </span>
            </button>
          </div>
        </div>

        {showTokenBox && (
          <form
            onSubmit={handleSaveToken}
            style={{
              marginTop: 16,
              paddingTop: 16,
              borderTop: "1px solid rgba(255,255,255,0.08)",
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <input
              type="text"
              dir="ltr"
              className={styles.input}
              style={{ flex: 1, minWidth: 260 }}
              placeholder="الصق Bot Token الجديد من BotFather (أو اتركه فارغاً للرجوع لـ .env)"
              value={newToken}
              onChange={(e) => setNewToken(e.target.value)}
            />
            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={savingToken}
            >
              {savingToken ? "جاري الحفظ..." : "حفظ التوكن"}
            </button>
          </form>
        )}
      </div>

      {/* Add New People: Auto-Discover + Manual Form */}
      <div className={styles.twoColEqual}>
        {/* 1-Click Auto Discovery */}
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>
                إضافة أشخاص جدد تلقائياً (أسهل طريقة)
              </h2>
              <p className={styles.panelSub}>
                خلي الشخص الجديد يفتح رابط البوت ويضغط <strong>Start</strong> (أو
                ضيف البوت في جروب)، ثم اضغط الزر ده:
              </p>
            </div>
          </div>

          <button
            type="button"
            className={styles.btnPrimary}
            onClick={handleDiscover}
            disabled={discovering}
            style={{ width: "100%", marginBottom: 14 }}
          >
            <RadarRoundedIcon sx={{ fontSize: 19 }} />
            <span>
              {discovering
                ? "جاري البحث عن رسائل البوت..."
                : "بحث عن أشخاص / جروبات راسلوا البوت"}
            </span>
          </button>

          {discovered && discovered.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {discovered.map((ch) => (
                <div
                  key={ch.chatId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "10px 12px",
                    borderRadius: 11,
                    background: "#0f0d0b",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  <div>
                    <strong>{ch.name}</strong>{" "}
                    {ch.username && (
                      <span style={{ fontSize: 12, color: "#9e9488" }} dir="ltr">
                        {ch.username}
                      </span>
                    )}
                    <div style={{ fontSize: 11.5, color: "#9e9488" }} dir="ltr">
                      Chat ID: {ch.chatId} ({ch.type})
                    </div>
                  </div>

                  {ch.alreadyAdded ? (
                    <span className={`${styles.badge} ${styles.badgeDelivered}`}>
                      مضاف بالفعل
                    </span>
                  ) : (
                    <button
                      type="button"
                      className={`${styles.btnPrimary} ${styles.btnSmall}`}
                      disabled={adding}
                      onClick={() =>
                        handleAddRecipient({
                          name: ch.name,
                          chatId: ch.chatId,
                          roleLabel:
                            ch.type === "group" || ch.type === "supergroup"
                              ? "جروب"
                              : "فريق العمل",
                        })
                      }
                    >
                      + إضافة فوراً
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Manual Add Form */}
        <form className={styles.panel} onSubmit={handleManualSubmit}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>إضافة مستلم يدوياً بالـ Chat ID</h2>
              <p className={styles.panelSub}>
                ضيف كاشير، شيف المطبخ، مدير الدليفري، أو جروب تليجرام
              </p>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className={styles.field}>
              <label>الاسم *</label>
              <input
                type="text"
                className={styles.input}
                placeholder="مثال: أحمد (الكاشير) أو جروب المطبخ"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label>رقم الـ Chat ID *</label>
                <input
                  type="text"
                  dir="ltr"
                  className={styles.input}
                  placeholder="مثال: 123456789"
                  value={chatId}
                  onChange={(e) => setChatId(e.target.value)}
                  required
                />
              </div>

              <div className={styles.field}>
                <label>الدور / القسم</label>
                <select
                  className={styles.select}
                  value={roleLabel}
                  onChange={(e) => setRoleLabel(e.target.value)}
                >
                  <option value="الإدارة">الإدارة</option>
                  <option value="الكاشير">الكاشير</option>
                  <option value="المطبخ">المطبخ</option>
                  <option value="الدليفري">الدليفري</option>
                  <option value="جروب">جروب تليجرام</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={adding}
            >
              <PersonAddAlt1RoundedIcon sx={{ fontSize: 18 }} />
              <span>{adding ? "جاري الإضافة..." : "إضافة لبوت التليجرام"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Recipients List Table */}
      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <h2 className={styles.panelTitle}>
              قائمة مستلمي الطلبات على التليجرام ({recipients.length})
            </h2>
            <p className={styles.panelSub}>
              يمكنك إيقاف أو تشغيل الإرسال لأي شخص بضغطة واحدة بدون حذفه
            </p>
          </div>
        </div>

        {recipients.length === 0 ? (
          <div className={styles.emptyState}>
            لا يوجد مستلمين في القائمة بعد. استخدم البحث التلقائي أو أضف Chat ID أعلاه.
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>القسم</th>
                  <th>Chat ID</th>
                  <th>مفعّل؟</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {recipients.map((rec) => (
                  <tr key={rec.id}>
                    <td>
                      <strong>{rec.name}</strong>
                    </td>
                    <td>
                      <span className={`${styles.badge} ${styles.badgeAmber}`}>
                        {rec.roleLabel}
                      </span>
                    </td>
                    <td dir="ltr" style={{ fontFamily: "monospace", fontSize: 13 }}>
                      {rec.chatId}
                    </td>
                    <td>
                      <label className={styles.switch}>
                        <input
                          type="checkbox"
                          checked={rec.active}
                          onChange={() => handleToggleActive(rec)}
                        />
                        <span className={styles.slider} />
                      </label>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className={`${styles.btnSecondary} ${styles.btnSmall}`}
                          disabled={testingId === rec.id}
                          onClick={() => handleTest(rec)}
                        >
                          <SendRoundedIcon sx={{ fontSize: 14 }} />
                          <span>
                            {testingId === rec.id ? "جاري..." : "اختبار"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`${styles.btnDanger} ${styles.btnSmall}`}
                          onClick={() => handleDeleteRecipient(rec)}
                        >
                          <DeleteOutlineRoundedIcon sx={{ fontSize: 15 }} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
