import styles from "./About.module.css";
import { Link } from "react-router";
import { useSelector } from "react-redux";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import LocalFireDepartmentRoundedIcon from "@mui/icons-material/LocalFireDepartmentRounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";

function About() {
  const items = useSelector((state) => state.products.items);
  const site = useSelector((state) => state.products.site);

  const img1 =
    items.find((p) => p.id === 1)?.image || items[0]?.image || site?.heroImage;
  const img2 =
    items.find((p) => p.id === 15)?.image || items[1]?.image || site?.heroImage;

  return (
    <section className={styles.containerAbout}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <span className={styles.eyebrow}>قصتنا</span>
          <h1>أكتر من مجرد مطعم... إحنا تجربة!</h1>
          <p>
            حكايتنا بدأت بحلم بسيط ووعد إننا نقدم أكل لذيذ بطعم مختلف في مكان
            دافي ومرحّب، بيجمع الناس على أكل حلو ولحظات مميزة.
          </p>
        </header>

        <div className={styles.content}>
          <div className={`${styles.column} ${styles.animateFirst}`}>
            <div className={styles.storyCard}>
              <h2>من نحن</h2>
              <span className={styles.accentLine} />
              <p>
                لما فتحنا أبوابنا كان هدفنا بسيط: نقدم أكل طازة ولذيذ في جو مريح
                تقدر تستمتع فيه بكل لحظة، وبجودة تحس بيها في كل قطمة.
              </p>
              <p>
                دي كانت بداية رحلتنا، وبحبكم ودعمكم مستمرين في التطور ونحافظ على
                أعلى جودة.
              </p>
            </div>

            {img1 && (
              <div className={styles.photoFrame}>
                <img
                  src={img1}
                  alt="صورة من المطعم"
                  className={styles.image}
                  loading="lazy"
                />
              </div>
            )}
          </div>

          <div className={`${styles.column} ${styles.animateSecond}`}>
            {img2 && (
              <div className={styles.photoFrame}>
                <img
                  src={img2}
                  alt="صورة من المطعم"
                  className={styles.image}
                  loading="lazy"
                />
              </div>
            )}

            <div className={styles.storyCard}>
              <div className={styles.featureBadge}>
                <FavoriteRoundedIcon sx={{ fontSize: 22 }} />
              </div>
              <h3>مكونات طازة كل يوم</h3>
              <p>
                بنختار أجود المكونات بعناية وبنحضر كل وجبة بشغف واهتمام وحب -
                وصفات من القلب، وخدمة بابتسامة، وتجربة هتفضل ترجعلها دايماً.
              </p>

              <div className={styles.pillars}>
                <span>
                  <LocalFireDepartmentRoundedIcon sx={{ fontSize: 17 }} />
                  تحضير فوري
                </span>
                <span>
                  <VerifiedRoundedIcon sx={{ fontSize: 17 }} />
                  جودة مضمونة
                </span>
              </div>

              <Link to="/menu" className={styles.ctaLink}>
                <span>استكشف المنيو</span>
                <ArrowBackRoundedIcon sx={{ fontSize: 18 }} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default About;
