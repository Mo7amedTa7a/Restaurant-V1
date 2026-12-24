import SimpleSlider from "../../Components/SliderHome/SliderHome";
import { SEO } from "../../Components/SEO/SEO.jsx";
import styles from "./Home.module.css";
import { useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { useEffect } from "react";
import { fetchProducts } from "../../apis/FetchProducts.js";
import { resolveMediaUrl } from "../../services/apiClient.js";
import ProductSkeleton from "../../Components/ProductSkeleton/ProductSkeleton.jsx";
import { useInView } from "react-intersection-observer";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CallRoundedIcon from "@mui/icons-material/CallRounded";
import LocationOnRoundedIcon from "@mui/icons-material/LocationOnRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import LocalFireDepartmentRoundedIcon from "@mui/icons-material/LocalFireDepartmentRounded";

function Home() {
  const { ref, inView } = useInView({
    triggerOnce: true,
    threshold: 0,
  });
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { items, categories, site, status, error } = useSelector(
    (state) => state.products,
  );

  useEffect(() => {
    if (status === "idle") {
      dispatch(fetchProducts());
    }
  }, [dispatch, status]);

  const sections = categories.map((cat) => ({
    ...cat,
    image: items.find((item) => item.categoryId === cat.id)?.image,
    count: items.filter((item) => item.categoryId === cat.id).length,
  }));

  if (error) {
    return <div className={styles.boxError}>{error}</div>;
  }

  const renderSections = () => {
    if (!items.length && (status === "loading" || status === "idle")) {
      return (
        <div className={styles.skeletonGrid}>
          {Array.from({ length: 4 }).map((_, index) => (
            <ProductSkeleton key={index} />
          ))}
        </div>
      );
    }

    return sections.map((cat, idx) => (
      <button
        type="button"
        key={cat.id}
        className={`${styles.categoryCard} ${inView ? styles.revealVisible : ""}`}
        style={{ "--delay": `${idx * 65}ms` }}
        onClick={() => navigate(`/menu?category=${cat.id}`)}
      >
        <div className={styles.cardMedia}>
          <img
            src={resolveMediaUrl(cat.image)}
            alt={cat.name}
            loading="lazy"
            decoding="async"
            className={styles.cardImg}
          />
          <div className={styles.cardScrim} />
        </div>

        <span className={styles.countPill}>{cat.count} صنف</span>

        <div className={styles.cardOverlay}>
          <div>
            <h3 className={styles.catName}>{cat.name}</h3>
            {cat.subtitle && (
              <span className={styles.catSubtitle}>{cat.subtitle}</span>
            )}
          </div>
          <span className={styles.arrowCircle} aria-hidden="true">
            <ArrowBackRoundedIcon sx={{ fontSize: 18 }} />
          </span>
        </div>
      </button>
    ));
  };

  return (
    <>
      <SEO
        title={`${site?.restaurantName || "FOMO"} — ${site?.tagline || "أكل بطعم مختلف"} في أسيوط الجديدة`}
        description="سندوتشات وفطائر وفرايز بوكس طازة بأسعار مناسبة في أسيوط الجديدة."
        keyword="FOMO, مطعم, سندوتشات, فطائر, فرايز, أسيوط"
      />

      <div className={styles.page}>
        {/* Instant-Loading Culinary Hero */}
        <section className={styles.hero}>
          {site?.heroImage && (
            <img
              src={resolveMediaUrl(site.heroImage)}
              alt="تشكيلة فطائر وسندوتشات وفرايز بوكس FOMO"
              className={styles.heroImage}
              fetchPriority="high"
              decoding="async"
            />
          )}

          <div className={styles.heroOverlay} />
          <div className={styles.heroEmberGlow} />

          <div className={styles.heroInner}>
            <div className={styles.locationBadge}>
              <LocationOnRoundedIcon sx={{ fontSize: 15, color: "#ffa82e" }} />
              <span>{site?.locationBadge || "أسيوط الجديدة • داخل TWINS CLUB"}</span>
            </div>

            <div className={styles.logoWrap}>
              <img
                className={styles.heroLogo}
                src="/fomo-logo.svg"
                alt={`لوجو ${site?.restaurantName || "FOMO"}`}
              />
            </div>

            <h1 className={styles.heroTitle}>
              {site?.tagline || "أكل بطعم مختلف"}
            </h1>

            <p className={styles.heroDescription}>
              {site?.heroDescription ||
                "سندوتشات شامي وفينو وسوري، فطائر حادقة وحلوة، وفرايز بوكس بإضافات وصوصات طازة تتعملك أول بأول."}
            </p>

            <div className={styles.ctaRow}>
              <button
                type="button"
                className={styles.primaryCta}
                onClick={() => navigate("/menu")}
              >
                <LocalFireDepartmentRoundedIcon sx={{ fontSize: 20 }} />
                <span>تصفح المنيو الآن</span>
                <ArrowBackRoundedIcon sx={{ fontSize: 19 }} />
              </button>

              <button
                type="button"
                className={styles.secondaryCta}
                onClick={() => navigate("/contact")}
              >
                <CallRoundedIcon sx={{ fontSize: 18 }} />
                <span>اتصل بنا</span>
              </button>
            </div>

            {/* Quick Stats Strip */}
            <div className={styles.statsStrip}>
              <div className={styles.statItem}>
                <strong>+{items.length || 62}</strong>
                <span>صنف طازة</span>
              </div>
              <span className={styles.statDivider} />
              <div className={styles.statItem}>
                <strong>{categories.length || 8}</strong>
                <span>أقسام متنوعة</span>
              </div>
              <span className={styles.statDivider} />
              <div className={styles.statItem}>
                <strong>20–35</strong>
                <span>دقيقة توصيل</span>
              </div>
            </div>
          </div>

          <a
            href="#menu-sections"
            className={styles.scrollCue}
            aria-label="انزل لأقسام المنيو"
          >
            <KeyboardArrowDownRoundedIcon sx={{ fontSize: 28 }} />
          </a>
        </section>

        {/* Infinite Marquee Services */}
        <SimpleSlider />

        {/* Editorial Menu Categories Showcase */}
        <section id="menu-sections" className={styles.categoriesSection}>
          <div className={styles.sectionHeader}>
            <span className={styles.eyebrow}>اختار مزاجك</span>
            <h2 className={styles.title}>أقسام المنيو</h2>
            <p className={styles.sectionSub}>
              اضغط على أي قسم عشان تدخل مباشرة على أصنافه وأسعاره
            </p>
          </div>

          <div ref={ref} className={styles.categoriesGrid}>
            {renderSections()}
          </div>

          {/* Bottom Spotlight CTA Banner */}
          <div className={styles.ctaBanner}>
            <div className={styles.ctaBannerText}>
              <span className={styles.bannerTag}>جعان دلوقتي؟</span>
              <h3>اطلب من المنيو في ثواني</h3>
              <p>اختار سادة أو موتزاريلا، زوّد صوصاتك، واستمتع بأسرع توصيل.</p>
            </div>
            <button
              type="button"
              className={styles.primaryCta}
              onClick={() => navigate("/menu")}
            >
              <span>افتح المنيو الكامل</span>
              <ArrowBackRoundedIcon sx={{ fontSize: 19 }} />
            </button>
          </div>
        </section>
      </div>
    </>
  );
}

export default Home;
