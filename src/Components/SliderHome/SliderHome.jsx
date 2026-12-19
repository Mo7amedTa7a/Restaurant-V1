import styles from "./SliderHome.module.css";
import LocalOfferRoundedIcon from "@mui/icons-material/LocalOfferRounded";
import CardGiftcardRoundedIcon from "@mui/icons-material/CardGiftcardRounded";
import RestaurantMenuRoundedIcon from "@mui/icons-material/RestaurantMenuRounded";
import WhatshotRoundedIcon from "@mui/icons-material/WhatshotRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";

const perks = [
  { text: "أكل سخن وطازة", sub: "بيتحضر لحظة بلحظة", Icon: WhatshotRoundedIcon },
  { text: "توصيل سريع", sub: "خلال 20 – 35 دقيقة", Icon: LocalShippingRoundedIcon },
  { text: "اختيار الشيف", sub: "خلطات وصوصات خاصة", Icon: StarRoundedIcon },
  { text: "أكل بطعم مختلف", sub: "جودة عالية وسعر مناسب", Icon: LocalOfferRoundedIcon },
  { text: "فطائر وسندوتشات", sub: "شامي • فينو • سوري", Icon: RestaurantMenuRoundedIcon },
  { text: "فرايز بوكس", sub: "إضافات وصوصات على كيفك", Icon: CardGiftcardRoundedIcon },
];

export default function SimpleSlider() {
  return (
    <section className={styles.section} aria-label="مميزاتنا وخدماتنا">
      <div className={styles.header}>
        <span className={styles.eyebrow}>ليه تختارنا؟</span>
        <h2 className={styles.title}>خدماتنا ومميزاتنا</h2>
      </div>

      <div className={styles.grid}>
        {perks.map(({ text, sub, Icon }) => (
          <div key={text} className={styles.card}>
            <div className={styles.iconBox}>
              <Icon className={styles.icon} />
            </div>
            <div className={styles.textCol}>
              <span className={styles.cardTitle}>{text}</span>
              <span className={styles.cardSub}>{sub}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
