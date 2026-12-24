import styles from "./ContactUs.module.css";
import { useSelector } from "react-redux";
import { FaMobileAlt, FaTelegramPlane } from "react-icons/fa";
import { FiSmartphone } from "react-icons/fi";
import LocationOnRoundedIcon from "@mui/icons-material/LocationOnRounded";

function ContactUs() {
  const site = useSelector((state) => state.products.site);
  const phones =
    Array.isArray(site?.phoneNumbers) && site.phoneNumbers.length > 0
      ? site.phoneNumbers
      : ["01123660182", "01030442397"];
  const email = site?.contactEmail || "mohamedtaha1625@gmail.com";
  const address =
    site?.address || "أسيوط الجديدة – خلف هايبر مول – داخل TWINS CLUB";

  return (
    <section className={styles.contactUs}>
      <div className={styles.header}>
        <span className={styles.eyebrow}>تواصل معنا</span>
        <h1 className={styles.title}>اتصل بنا</h1>
        <p className={styles.subtitle}>
          {site?.workingHours || "فريقنا جاهز لاستقبال طلباتك واستفساراتك يومياً"}
        </p>
      </div>

      <div className={styles.contactContainer}>
        {phones.map((num, idx) => (
          <a
            key={`${num}-${idx}`}
            href={`tel:${num}`}
            className={`${styles.contactBox} ${
              idx === 0 ? styles.animateOne : styles.animateTwo
            }`}
          >
            <span
              className={`${styles.iconOrb} ${
                idx === 0 ? styles.phoneOrb : styles.complaintOrb
              }`}
            >
              {idx === 0 ? <FaMobileAlt /> : <FiSmartphone />}
            </span>
            <h3 className={idx === 0 ? styles.phoneTitle : styles.complaintTitle}>
              {idx === 0 ? "اتصل بنا" : "للطلبات والشكاوى"}
            </h3>
            <p className={styles.contactText} dir="ltr">
              {num}
            </p>
            <span className={styles.hint}>اضغط للاتصال المباشر</span>
          </a>
        ))}

        {email && (
          <a
            href={`mailto:${email}`}
            className={`${styles.contactBox} ${styles.animateThree}`}
          >
            <span className={`${styles.iconOrb} ${styles.emailOrb}`}>
              <FaTelegramPlane />
            </span>
            <h3 className={styles.emailTitle}>راسلنا على الإيميل</h3>
            <p className={styles.emailText} dir="ltr">
              {email}
            </p>
            <span className={styles.hint}>بنرد في أسرع وقت</span>
          </a>
        )}
      </div>

      {/* Branch Location Banner */}
      <div className={styles.locationCard}>
        <span className={styles.locationOrb}>
          <LocationOnRoundedIcon sx={{ fontSize: 28 }} />
        </span>
        <div>
          <h3>عنوان الفرع</h3>
          <p>{address}</p>
        </div>
      </div>
    </section>
  );
}

export default ContactUs;
