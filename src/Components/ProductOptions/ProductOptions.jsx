import { currency } from "./productHelpers";
import styles from "./ProductOptions.module.css";

// اختيار (سادة / موتزاريلا) بتصميم Segmented Pill مخصص للـ RTL
export default function ProductOptions({ options, value, onChange, compact = false }) {
  if (!options) return null;

  return (
    <div
      className={`${styles.track} ${compact ? styles.compact : ""}`}
      role="radiogroup"
      aria-label="اختيار النوع"
    >
      {options.map((opt, index) => {
        const active = value === index;
        return (
          <button
            key={opt.label}
            type="button"
            role="radio"
            aria-checked={active}
            className={`${styles.pill} ${active ? styles.active : ""}`}
            onClick={() => onChange(index)}
          >
            <span className={styles.label}>{opt.label}</span>
            <span className={styles.price}>
              {opt.price} {currency}
            </span>
          </button>
        );
      })}
    </div>
  );
}
