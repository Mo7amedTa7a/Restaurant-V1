import { useState } from "react";
import styles from "./Register.module.css";
import { useDispatch, useSelector } from "react-redux";
import { registerUser } from "../../features/auth/AuthSlice";
import { Link, useLocation, useNavigate } from "react-router";
import { LOYALTY_CONFIG } from "../../config/loyaltyConfig";

export default function Register() {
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
    const data = Object.fromEntries(formData.entries());

    if (data.userPass !== data.passConfirm) {
      setErrorMsg("كلمتا السر غير متطابقتين!");
      return;
    }

    try {
      await dispatch(
        registerUser({
          userName: data.userName,
          userPhoneNumber: data.userPhoneNumber,
          userPass: data.userPass,
        }),
      ).unwrap();

      e.target.reset();
      navigate(redirectTo);
    } catch (errMsg) {
      setErrorMsg(String(errMsg || "فشل إنشاء الحساب."));
    }
  };

  return (
    <section className={styles.registerPage}>
      <div className={styles.registerCard}>
        <div className={styles.logo}>
          <Link to="/">
            <img src="/fomo-logo.svg" alt="لوجو FOMO" />
          </Link>
        </div>

        <div className={styles.heading}>
          <h2>إنشاء حساب نقاط FOMO</h2>
          <p>
            اكسب نقطة مع كل {loyalty.EGP_PER_POINT} جنيه — وعند{" "}
            {loyalty.FREE_ORDER_POINTS} نقطة تاخد أوردر مجاني!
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

        <form className={styles.registerForm} onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label htmlFor="user-name">الاسم بالكامل</label>
            <input
              type="text"
              id="user-name"
              name="userName"
              placeholder="اكتب اسمك بالكامل"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="user-phone">رقم التليفون</label>
            <input
              type="tel"
              id="user-phone"
              name="userPhoneNumber"
              placeholder="اكتب رقم تليفونك"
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
              placeholder="اكتب كلمة سر"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="user-passConfirm">تأكيد كلمة السر</label>
            <input
              type="password"
              id="user-passConfirm"
              name="passConfirm"
              placeholder="اكتب كلمة السر تاني"
              required
            />
          </div>

          <button
            type="submit"
            className={styles.registerButton}
            disabled={loading}
          >
            {loading ? "جاري إنشاء الحساب..." : "إنشاء حساب"}
          </button>
        </form>

        <p className={styles.footerText}>
          عندك حساب؟{" "}
          <Link to="/login" state={{ from: redirectTo }}>
            تسجيل الدخول
          </Link>
        </p>

        <p className={styles.footerText} style={{ marginTop: "10px" }}>
          <Link to="/menu">أو كمّل الطلب كضيف بدون تسجيل</Link>
        </p>
      </div>
    </section>
  );
}
