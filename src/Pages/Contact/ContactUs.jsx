import styles from "./ContactUs.module.css";
import { FaMobileAlt, FaTelegramPlane } from "react-icons/fa";
import { FiSmartphone } from "react-icons/fi";
import LocationOnRoundedIcon from "@mui/icons-material/LocationOnRounded";

function ContactUs() {
  return (
    <section className={styles.contactUs}>
      <div className={styles.header}>
        <span className={styles.eyebrow}>تواصل معنا</span>
        <h1 className={styles.title}>اتصل بنا</h1>
        <p className={styles.subtitle}>
          فريقنا جاهز لاستقبال طلباتك واستفساراتك يومياً
        </p>
      </div>

      <div className={styles.contactContainer}>
        {/* Contact 1 */}
        <a
          href="tel:01123660182"
          className={`${styles.contactBox} ${styles.animateOne}`}
        >
          <span className={`${styles.iconOrb} ${styles.phoneOrb}`}>
            <FaMobileAlt />
          </span>
          <h3 className={styles.phoneTitle}>اتصل بنا</h3>
          <p className={styles.contactText} dir="ltr">
            01123660182
          </p>
          <span className={styles.hint}>اضغط للاتصال المباشر</span>
        </a>

        {/* Contact 2 */}
        <a
          href="tel:01030442397"
          className={`${styles.contactBox} ${styles.animateTwo}`}
        >
          <span className={`${styles.iconOrb} ${styles.complaintOrb}`}>
            <FiSmartphone />
          </span>
          <h3 className={styles.complaintTitle}>للطلبات والشكاوى</h3>
          <p className={styles.contactText} dir="ltr">
            01030442397
          </p>
          <span className={styles.hint}>متاح طوال اليوم</span>
        </a>

        {/* Email */}
        <a
          href="mailto:mohamedtaha1625@gmail.com"
          className={`${styles.contactBox} ${styles.animateThree}`}
        >
          <span className={`${styles.iconOrb} ${styles.emailOrb}`}>
            <FaTelegramPlane />
          </span>
          <h3 className={styles.emailTitle}>راسلنا على الإيميل</h3>
          <p className={styles.emailText} dir="ltr">
            mohamedtaha1625@gmail.com
          </p>
          <span className={styles.hint}>بنرد في أسرع وقت</span>
        </a>
      </div>

      {/* Branch Location Banner */}
      <div className={styles.locationCard}>
        <span className={styles.locationOrb}>
          <LocationOnRoundedIcon sx={{ fontSize: 28 }} />
        </span>
        <div>
          <h3>عنوان الفرع</h3>
          <p>أسيوط الجديدة – خلف هايبر مول – داخل TWINS CLUB</p>
        </div>
      </div>
    </section>
  );
}

export default ContactUs;