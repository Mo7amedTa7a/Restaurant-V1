import styles from "./Footer.module.css";
import { Link } from "react-router";
import FacebookIcon from "@mui/icons-material/Facebook";
import InstagramIcon from "@mui/icons-material/Instagram";
import MusicNoteIcon from "@mui/icons-material/MusicNote";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import CallOutlinedIcon from "@mui/icons-material/CallOutlined";

const socialLinks = [
  { Icon: FacebookIcon, link: "#", label: "فيسبوك" },
  { Icon: InstagramIcon, link: "#", label: "إنستجرام" },
  { Icon: MusicNoteIcon, link: "#", label: "تيك توك" },
];

const Footer = () => {
  return (
    <footer className={styles.footer}>
      <div className={styles.glowLine} />

      <div className={styles.container}>
        <div className={styles.brandCol}>
          <img src="/fomo-logo.svg" alt="FOMO" className={styles.logo} />
          <p className={styles.tagline}>
            أكل بطعم مختلف - سندوتشات وفطائر وفرايز بوكس بتتحضر طازة أول بأول.
          </p>
          <div className={styles.addressChip}>
            <LocationOnOutlinedIcon sx={{ fontSize: 18, color: "#f5820b" }} />
            <span>أسيوط الجديدة – خلف هايبر مول – داخل TWINS CLUB</span>
          </div>
        </div>

        <div className={styles.linksCol}>
          <h4>روابط سريعة</h4>
          <div className={styles.navGrid}>
            <Link to="/">الرئيسية</Link>
            <Link to="/menu">المنيو</Link>
            <Link to="/about">من نحن</Link>
            <Link to="/contact">اتصل بنا</Link>
          </div>
        </div>

        <div className={styles.contactCol}>
          <h4>للطلبات والتواصل</h4>
          <div className={styles.phones}>
            <a href="tel:01123660182" className={styles.phoneChip} dir="ltr">
              <CallOutlinedIcon sx={{ fontSize: 16 }} />
              <span>01123660182</span>
            </a>
            <a href="tel:01030442397" className={styles.phoneChip} dir="ltr">
              <CallOutlinedIcon sx={{ fontSize: 16 }} />
              <span>01030442397</span>
            </a>
          </div>

          <div className={styles.socialLinks}>
            {socialLinks.map(({ Icon, link, label }) => (
              <a
                key={label}
                href={link}
                className={styles.socialIcon}
                aria-label={label}
              >
                <Icon />
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <p className={styles.copyright}>
          © 2026 <span>FOMO</span> - جميع الحقوق محفوظة
        </p>
      </div>
    </footer>
  );
};

export default Footer;
