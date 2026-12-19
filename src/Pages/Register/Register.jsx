import styles from "./Register.module.css";
import { useDispatch } from "react-redux";
import { register } from "../../features/auth/AuthSlice";
import { Link, useNavigate } from "react-router";

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());

    // Check passwords
    if (data.userPass !== data.passConfirm) {
      alert("كلمتا السر غير متطابقتين!");
      return;
    }

    // Get all users
    const users = JSON.parse(localStorage.getItem("users")) || [];

    // Check if phone number already exists
    const userExists = users.some(
      (user) => user.userPhoneNumber === data.userPhoneNumber,
    );

    if (userExists) {
      alert("المستخدم ده موجود قبل كده. سجّل دخولك.");
      return;
    }

    // Remove confirm password
    delete data.passConfirm;

    // Register user
    dispatch(register(data));

    // Reset form
    e.target.reset();

    // Go to home
    navigate("/");
  };

  return (
    <section className={styles.registerPage}>
      <div className={styles.registerCard}>
        <div className={styles.logo}>
          <Link to='/'><img src="/fomo-logo.svg" alt="لوجو FOMO" /></Link>
        </div>

        <div className={styles.heading}>
          <h2>إنشاء حساب</h2>
          <p>انضم لينا واستمتع بأكل لذيذ.</p>
        </div>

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

          <button type="submit" className={styles.registerButton}>
            إنشاء حساب
          </button>
        </form>

        <p className={styles.footerText}>
          عندك حساب؟ <Link to='/login'>تسجيل الدخول</Link>
        </p>
      </div>
    </section>
  );
}
