import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { loginUser, logout } from "../../features/auth/AuthSlice";
import apiClient from "../../services/apiClient";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import RestaurantMenuRoundedIcon from "@mui/icons-material/RestaurantMenuRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import StarsRoundedIcon from "@mui/icons-material/StarsRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import OverviewTab from "./tabs/OverviewTab";
import OrdersTab from "./tabs/OrdersTab";
import MenuTab from "./tabs/MenuTab";
import CustomersTab from "./tabs/CustomersTab";
import LoyaltyTab from "./tabs/LoyaltyTab";
import TelegramTab from "./tabs/TelegramTab";
import SettingsTab from "./tabs/SettingsTab";
import styles from "./AdminDashboard.module.css";

const TABS = [
  {
    id: "overview",
    label: "الإحصائيات والحسابات",
    desc: "ملخص المبيعات اليومية والشهرية والأرباح والخصومات والأصناف الأكثر طلباً",
    Icon: DashboardRoundedIcon,
  },
  {
    id: "orders",
    label: "الطلبات",
    desc: "متابعة الطلبات الواردة، تغيير حالتها، وإعادة إرسالها لبوت التليجرام",
    Icon: ReceiptLongRoundedIcon,
  },
  {
    id: "menu",
    label: "المنيو والأقسام",
    desc: "إضافة وتعديل وحذف الأصناف والأقسام والأسعار ورفع صور المنتجات",
    Icon: RestaurantMenuRoundedIcon,
  },
  {
    id: "customers",
    label: "العملاء والنقاط",
    desc: "عرض كل العملاء المسجّلين، إجمالي طلباتهم، والتحكم المباشر في نقاطهم",
    Icon: PeopleAltRoundedIcon,
  },
  {
    id: "loyalty",
    label: "إعدادات النقاط",
    desc: "تعديل معادلة احتساب النقاط، حد الأوردر المجاني، ونقاط الترحيب",
    Icon: StarsRoundedIcon,
  },
  {
    id: "telegram",
    label: "بوت التليجرام",
    desc: "إضافة أشخاص وجروبات جديدة لاستقبال الطلبات تلقائياً واختبار الإرسال",
    Icon: SendRoundedIcon,
  },
  {
    id: "settings",
    label: "إعدادات الموقع",
    desc: "تعديل اسم المطعم، العنوان، أرقام التواصل، رسوم التوصيل، وحالة الفتح",
    Icon: SettingsRoundedIcon,
  },
];

export default function AdminDashboard() {
  const dispatch = useDispatch();
  const { user, isLoggedIn, loading: authLoading } = useSelector(
    (state) => state.auth,
  );

  const isAdmin = isLoggedIn && user?.role === "admin";

  const [activeTab, setActiveTab] = useState("overview");
  const [refreshTick, setRefreshTick] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [isOrderingOpen, setIsOrderingOpen] = useState(true);
  const [toast, setToast] = useState(null);

  // Admin Login Gate state
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    apiClient
      .get("/admin/stats?days=7")
      .then(({ data }) => {
        if (!active) return;
        setPendingCount(data?.statusBreakdown?.pending || 0);
        setIsOrderingOpen(data?.isOrderingOpen !== false);
      })
      .catch(() => {
        // handled inside tabs
      });
    return () => {
      active = false;
    };
  }, [isAdmin, refreshTick]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    try {
      const res = await dispatch(
        loginUser({ userPhoneNumber: phone, userPass: password }),
      ).unwrap();
      if (res?.user?.role !== "admin") {
        setLoginError("هذا الحساب ليس لديه صلاحيات الأدمن.");
      }
    } catch (err) {
      setLoginError(String(err || "بيانات الدخول غير صحيحة."));
    }
  };

  if (!isAdmin) {
    return (
      <div className={styles.loginGate}>
        <div className={styles.loginBox}>
          <div style={{ textAlign: "center" }}>
            <img src="/fomo-logo.svg" alt="FOMO" style={{ height: 42 }} />
          </div>
          <h2>لوحة تحكم إدارة FOMO</h2>
          <p>سجّل دخولك بحساب المدير (الأدمن) للتحكم الكامل في الموقع</p>

          {isLoggedIn && user?.role !== "admin" && (
            <div className={styles.errorAlert}>
              أنت مسجّل حالياً بحساب عميل ({user?.userName}). سجّل خروج وادخل بحساب الأدمن.
            </div>
          )}

          {loginError && <div className={styles.errorAlert}>{loginError}</div>}

          <form
            onSubmit={handleAdminLogin}
            style={{ display: "flex", flexDirection: "column", gap: 14 }}
          >
            <div className={styles.field}>
              <label htmlFor="adm-phone">رقم تليفون الأدمن</label>
              <input
                id="adm-phone"
                type="tel"
                inputMode="numeric"
                className={styles.input}
                placeholder="01000000000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="adm-pass">كلمة السر</label>
              <input
                id="adm-pass"
                type="password"
                className={styles.input}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={authLoading}
              style={{ width: "100%", padding: "12px" }}
            >
              {authLoading ? "جاري التحقق..." : "دخول للوحة التحكم"}
            </button>
          </form>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 16,
              gap: 10,
            }}
          >
            <Link to="/" className={styles.sideLinkBtn} style={{ flex: 1 }}>
              العودة للموقع
            </Link>
            {isLoggedIn && (
              <button
                type="button"
                className={styles.logoutBtn}
                onClick={() => dispatch(logout())}
              >
                تسجيل خروج
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currentTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];

  const handleQuickRefresh = () => {
    setRefreshTick((n) => n + 1);
    showToast("تم تحديث البيانات");
  };

  return (
    <div className={styles.shell}>
      {/* Desktop Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.brandBox}>
          <img src="/fomo-logo.svg" alt="FOMO" className={styles.brandLogo} />
          <span className={styles.adminTag}>لوحة الإدارة</span>
        </div>

        <nav className={styles.navList} aria-label="أقسام لوحة التحكم">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`${styles.navBtn} ${
                activeTab === id ? styles.navBtnActive : ""
              }`}
              onClick={() => setActiveTab(id)}
            >
              <Icon sx={{ fontSize: 20 }} />
              <span>{label}</span>
              {id === "orders" && pendingCount > 0 && (
                <span className={styles.navBadge}>{pendingCount}</span>
              )}
            </button>
          ))}
        </nav>

        <div className={styles.sideFooter}>
          <div className={styles.adminInfo}>
            <strong>{user?.userName || "مدير FOMO"}</strong>
            <span dir="ltr">{user?.userPhoneNumber}</span>
          </div>

          <Link to="/" className={styles.sideLinkBtn}>
            <StorefrontRoundedIcon sx={{ fontSize: 18 }} />
            <span>فتح واجهة الموقع</span>
          </Link>

          <button
            type="button"
            className={styles.logoutBtn}
            onClick={() => dispatch(logout())}
          >
            <LogoutRoundedIcon sx={{ fontSize: 18 }} />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className={styles.main}>
        {/* Mobile Horizontal Tabs */}
        <div className={styles.mobileNav}>
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`${styles.pillBtn} ${
                activeTab === id ? styles.pillBtnActive : ""
              }`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                whiteSpace: "nowrap",
              }}
              onClick={() => setActiveTab(id)}
            >
              <Icon sx={{ fontSize: 16 }} />
              <span>{label}</span>
              {id === "orders" && pendingCount > 0 ? ` (${pendingCount})` : ""}
            </button>
          ))}
        </div>

        {/* Top Bar */}
        <header className={styles.topbar}>
          <div className={styles.topbarTitle}>
            <h1>{currentTabMeta.label}</h1>
            <p>{currentTabMeta.desc}</p>
          </div>

          <div className={styles.topbarActions}>
            <span
              className={`${styles.statusChip} ${
                isOrderingOpen ? styles.statusOpen : styles.statusClosed
              }`}
            >
              {isOrderingOpen ? "● المطعم مفتوح للطلبات" : "● المطعم مغلق مؤقتاً"}
            </span>

            <button
              type="button"
              className={styles.btnSecondary}
              onClick={handleQuickRefresh}
            >
              <RefreshRoundedIcon sx={{ fontSize: 18 }} />
              <span>تحديث</span>
            </button>

            <Link to="/" className={styles.btnSecondary} style={{ textDecoration: "none" }}>
              <StorefrontRoundedIcon sx={{ fontSize: 18 }} />
              <span>الموقع</span>
            </Link>
          </div>
        </header>

        <main className={styles.content}>
          {activeTab === "overview" && (
            <OverviewTab
              refreshTick={refreshTick}
              onNavigateTab={setActiveTab}
              showToast={showToast}
            />
          )}
          {activeTab === "orders" && (
            <OrdersTab
              refreshTick={refreshTick}
              onOrderChanged={() => setRefreshTick((n) => n + 1)}
              showToast={showToast}
            />
          )}
          {activeTab === "menu" && (
            <MenuTab refreshTick={refreshTick} showToast={showToast} />
          )}
          {activeTab === "customers" && (
            <CustomersTab refreshTick={refreshTick} showToast={showToast} />
          )}
          {activeTab === "loyalty" && (
            <LoyaltyTab refreshTick={refreshTick} showToast={showToast} />
          )}
          {activeTab === "telegram" && (
            <TelegramTab refreshTick={refreshTick} showToast={showToast} />
          )}
          {activeTab === "settings" && (
            <SettingsTab
              refreshTick={refreshTick}
              onSiteStatusChange={setIsOrderingOpen}
              showToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`${styles.toast} ${
            toast.type === "error" ? styles.toastError : styles.toastSuccess
          }`}
          role="status"
        >
          {toast.type === "error" ? (
            <ErrorOutlineRoundedIcon sx={{ fontSize: 20 }} />
          ) : (
            <CheckCircleRoundedIcon sx={{ fontSize: 20 }} />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
