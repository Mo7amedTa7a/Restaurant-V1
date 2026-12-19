import { NavLink } from "react-router";
import { useSelector } from "react-redux";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import RestaurantMenuRoundedIcon from "@mui/icons-material/RestaurantMenuRounded";
import ShoppingBagRoundedIcon from "@mui/icons-material/ShoppingBagRounded";
import InfoRoundedIcon from "@mui/icons-material/InfoRounded";
import CallRoundedIcon from "@mui/icons-material/CallRounded";
import styles from "./MobileNav.module.css";

export default function MobileNav({ onOpenCart }) {
  const items = useSelector((state) => state.cart.items);
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <nav className={styles.dock} aria-label="التنقل السفلي للموبايل">
      <NavLink
        to="/"
        end
        className={({ isActive }) =>
          `${styles.tab} ${isActive ? styles.active : ""}`
        }
      >
        <HomeRoundedIcon className={styles.icon} />
        <span>الرئيسية</span>
      </NavLink>

      <NavLink
        to="/menu"
        className={({ isActive }) =>
          `${styles.tab} ${isActive ? styles.active : ""}`
        }
      >
        <RestaurantMenuRoundedIcon className={styles.icon} />
        <span>المنيو</span>
      </NavLink>

      <button
        type="button"
        className={styles.centerCart}
        onClick={onOpenCart}
        aria-label="فتح السلة"
      >
        <span className={styles.cartOrb}>
          <ShoppingBagRoundedIcon sx={{ fontSize: 24 }} />
          {totalQty > 0 && (
            <span key={totalQty} className={styles.badge}>
              {totalQty}
            </span>
          )}
        </span>
        <span className={styles.centerLabel}>السلة</span>
      </button>

      <NavLink
        to="/about"
        className={({ isActive }) =>
          `${styles.tab} ${isActive ? styles.active : ""}`
        }
      >
        <InfoRoundedIcon className={styles.icon} />
        <span>من نحن</span>
      </NavLink>

      <NavLink
        to="/contact"
        className={({ isActive }) =>
          `${styles.tab} ${isActive ? styles.active : ""}`
        }
      >
        <CallRoundedIcon className={styles.icon} />
        <span>اتصل بنا</span>
      </NavLink>
    </nav>
  );
}

