import { Link, useNavigate } from "react-router";
import styles from "./Login.module.css";
import { useDispatch } from "react-redux";
import { login } from "../../features/auth/AuthSlice";

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    const formData = new FormData(e.target);
    const userData = Object.fromEntries(formData.entries());

    const users = JSON.parse(localStorage.getItem("users")) || [];

    const foundUser = users.find(
      (user) =>
        user.userPhoneNumber === userData.userPhoneNumber &&
        user.userPass === userData.userPass,
    );

    if (!foundUser) {
      alert("لازم تعمل حساب الأول.");

      navigate("/register");

      return;
    }

    dispatch(login(foundUser));

    e.target.reset();

    navigate("/");
  };

  return (
    <section className={styles.loginPage}>
      <div className={styles.loginCard}>
        <div className={styles.logo}>
          <Link to='/'><img src="/fomo-logo.svg" alt="لوجو FOMO" /></Link>
        </div>

        <div className={styles.heading}>
          <h2>أهلاً بيك من تاني!</h2>
          <p>سجّل دخولك وكمّل رحلتك مع الأكل الحلو.</p>
        </div>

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

          <button type="submit" className={styles.loginButton}>
            تسجيل الدخول
          </button>
        </form>

        <p className={styles.footerText}>
          جعان على أكل حلو؟ <Link to='/register'>أنشئ حساب</Link>
        </p>
      </div>
    </section>
  );
}
