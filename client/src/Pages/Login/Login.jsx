import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import styles from "./Login.module.css";
import { useDispatch, useSelector } from "react-redux";
import { loginUser } from "../../features/auth/AuthSlice";
import { LOYALTY_CONFIG } from "../../config/loyaltyConfig";

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const loading = useSelector((state) => state.auth.loading);
  const loyalty = useSelector((state) => state.products.loyalty) || LOYALTY_CONFIG;
  const redirectTo = location.state?.from || "/";
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const formData = new FormData(e.target);
    const userData = Object.fromEntries(formData.entries());

    try {
      await dispatch(
        loginUser({
          userPhoneNumber: userData.userPhoneNumber,
          userPass: userData.userPass,
        }),
      ).unwrap();

      e.target.reset();
      navigate(redirectTo);
    } catch (errMsg) {
      setErrorMsg(String(errMsg || "فشل تسجيل الدخول."));
    }
  };

  return (
    <section className={styles.loginPage}>
      <div className={styles.loginCard}>
        <div className={styles.logo}>
          <Link to="/">
            <img src="/fomo-logo.svg" alt="لوجو FOMO" />
          </Link>
        </div>

        <div className={styles.heading}>
          <h2>أهلاً بيك في FOMO!</h2>
          <p>
            سجّل دخولك واكسب نقاط على كل أوردر ({loyalty.FREE_ORDER_POINTS}{" "}
            نقطة = أوردر مجاني)
          </p>
        </div>

        {errorMsg && (
          <div
            style={{
              padding: "10px 14px",
              marginBottom: "16px",
              borderRadius: "12px",
              background: "rgba(239,68,68,0.14)",
              border: "1px solid rgba(239,68,68,0.4)",
              color: "#fca5a5",
              fontSize: "13.5px",
              fontWeight: 600,
              textAlign: "center",
            }}
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.loginForm}>
          <div className={styles.formGroup}>
            <label htmlFor="user-name">رقم التليفون</label>
            <input
              type="tel"
              id="user-name"
              name="userPhoneNumber"
              placeholder="رقم التليفون"
              inputMode="numeric"
              pattern="[0-9]*"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="user-pass">كلمة السر</label>
            <input
              type="password"
              id="user-pass"
              name="userPass"
              placeholder="اكتب كلمة السر"
              required
            />
          </div>

          <button
            type="submit"
            className={styles.loginButton}
            disabled={loading}
          >
            {loading ? "جاري تسجيل الدخول..." : "تسجيل الدخول"}
          </button>
        </form>

        <p className={styles.footerText}>
          معندكش حساب؟{" "}
          <Link to="/register" state={{ from: redirectTo }}>
            أنشئ حساب واكسب نقاط
          </Link>
        </p>

        <p className={styles.footerText} style={{ marginTop: "10px" }}>
          <Link to="/menu">أو كمّل الطلب كضيف بدون تسجيل (بدون نقاط)</Link>
        </p>
      </div>
    </section>
  );
}
