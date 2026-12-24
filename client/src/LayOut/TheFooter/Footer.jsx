import styles from "./Footer.module.css";
import { Link } from "react-router";
import { useSelector } from "react-redux";
import FacebookIcon from "@mui/icons-material/Facebook";
import InstagramIcon from "@mui/icons-material/Instagram";
import MusicNoteIcon from "@mui/icons-material/MusicNote";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import CallOutlinedIcon from "@mui/icons-material/CallOutlined";

const Footer = () => {
  const site = useSelector((state) => state.products.site);
  const phones =
    Array.isArray(site?.phoneNumbers) && site.phoneNumbers.length > 0
      ? site.phoneNumbers
      : ["01123660182", "01030442397"];

  const socialLinks = [
    { Icon: FacebookIcon, link: site?.social?.facebook || "#", label: "فيسبوك" },
    { Icon: InstagramIcon, link: site?.social?.instagram || "#", label: "إنستجرام" },
    { Icon: MusicNoteIcon, link: site?.social?.tiktok || "#", label: "تيك توك" },
  ];

  return (
    <footer className={styles.footer}>
      <div className={styles.glowLine} />

      <div className={styles.container}>
        <div className={styles.brandCol}>
          <img src="/fomo-logo.svg" alt={site?.restaurantName || "FOMO"} className={styles.logo} />
          <p className={styles.tagline}>
            {site?.tagline || "أكل بطعم مختلف"} - {site?.heroDescription || "سندوتشات وفطائر وفرايز بوكس بتتحضر طازة أول بأول."}
          </p>
          <div className={styles.addressChip}>
            <LocationOnOutlinedIcon sx={{ fontSize: 18, color: "#f5820b" }} />
            <span>{site?.address || "أسيوط الجديدة – خلف هايبر مول – داخل TWINS CLUB"}</span>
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
            {phones.map((num) => (
              <a key={num} href={`tel:${num}`} className={styles.phoneChip} dir="ltr">
                <CallOutlinedIcon sx={{ fontSize: 16 }} />
                <span>{num}</span>
              </a>
            ))}
          </div>

          <div className={styles.socialLinks}>
            {socialLinks.map(({ Icon, link, label }) => (
              <a
                key={label}
                href={link}
                target={link && link !== "#" ? "_blank" : undefined}
                rel={link && link !== "#" ? "noreferrer" : undefined}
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
          © 2026 <span>{site?.restaurantName || "FOMO"}</span> - جميع الحقوق محفوظة
        </p>
      </div>
    </footer>
  );
};

export default Footer;
