import SidBar from "./SidBar/SidBar.jsx";
import Header from "./Header/Header.jsx";
import MobileNav from "./MobileNav/MobileNav.jsx";
import { Outlet, useLocation } from "react-router";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import ShoppingBagRoundedIcon from "@mui/icons-material/ShoppingBagRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import Footer from "./TheFooter/Footer.jsx";
import { currency } from "../Components/ProductOptions/productHelpers";
import styles from "./LayOut.module.css";

const LayOut = () => {
  const [showSide, setShowSide] = useState(false);
  const { pathname } = useLocation();
  const cartItems = useSelector((state) => state.cart.items);

  const totalQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0,
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowSide(false);
    };
    if (showSide) {
      document.addEventListener("keydown", onKeyDown);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [showSide]);

  const showFloatingCart = pathname === "/menu" && totalQty > 0 && !showSide;

  return (
    <div className={styles.layout}>
      <Header setShowSide={setShowSide} />

      {/* Backdrop overlay */}
      <div
        className={`${styles.backdrop} ${showSide ? styles.backdropOpen : ""}`}
        onClick={() => setShowSide(false)}
        aria-hidden="true"
      />

      {/* Cart Drawer (Desktop right) / Bottom Sheet (Mobile) */}
      <aside
        className={`${styles.drawer} ${showSide ? styles.drawerOpen : ""}`}
        aria-label="سلة المشتريات"
        aria-hidden={!showSide}
      >
        <SidBar onClose={() => setShowSide(false)} />
      </aside>

      {/* Main Content */}
      <main className={styles.main}>
        <Outlet />
      </main>

      {/* Floating Live Cart Pill on /menu */}
      {showFloatingCart && (
        <button
          type="button"
          className={styles.floatingCart}
          onClick={() => setShowSide(true)}
        >
          <span className={styles.floatingLeft}>
            <span className={styles.floatingCount}>{totalQty}</span>
            <ShoppingBagRoundedIcon sx={{ fontSize: 20 }} />
            <span>عرض طلبك</span>
          </span>
          <span className={styles.floatingRight}>
            <strong>
              {subtotal} {currency}
            </strong>
            <ArrowBackRoundedIcon sx={{ fontSize: 18 }} />
          </span>
        </button>
      )}

      <Footer />

      {/* Mobile Bottom Navigation Dock */}
      <MobileNav onOpenCart={() => setShowSide((prev) => !prev)} />
    </div>
  );
};

export default LayOut;
