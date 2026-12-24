import styles from "./Header.module.css";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import StarsRoundedIcon from "@mui/icons-material/StarsRounded";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { setSearch } from "../../features/SearchSlice/SearchSlice";
import { useEffect, useRef, useState } from "react";
import LogoutButton from "../../Components/Logout/Logout";

const NavHeader = [
  { path: "/", name: "الرئيسية" },
  { path: "/menu", name: "المنيو" },
  { path: "/about", name: "من نحن" },
  { path: "/contact", name: "اتصل بنا" },
];

function Header({ setShowSide }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const itemsInCart = useSelector((state) => state.cart.items);
  const search = useSelector((state) => state.search.textSearch);
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const user = useSelector((state) => state.auth.user);
  const menuRef = useRef(null);
  const progressRef = useRef(null);

  const totalQty = itemsInCart.reduce((acc, item) => acc + item.quantity, 0);

  const location = useLocation();
  const isHome = location.pathname === "/";

  const [isScrolled, setIsScrolled] = useState(false);
  const [menuPath, setMenuPath] = useState(null);
  const menu = menuPath === location.pathname;

  const handleSearch = (e) => {
    const val = e.target.value;
    dispatch(setSearch(val));
    if (val.trim() && location.pathname !== "/menu") {
      navigate("/menu");
    }
  };

  useEffect(() => {
    setShowSide(false);
  }, [location.pathname, setShowSide]);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 36);
      if (progressRef.current) {
        const max =
          document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(1, y / max) : 0;
        progressRef.current.style.transform = `scaleX(${ratio})`;
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuPath(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header
      className={`${styles.appBar} ${
        isHome && !isScrolled ? styles.homeHeader : styles.scrolledHeader
      }`}
    >
      <div className={styles.inner}>
        {/* Brand Logo (Right side in RTL) */}
        <Link to="/" className={styles.brandLink} aria-label="الصفحة الرئيسية">
          <img src="/fomo-logo.svg" alt="FOMO" className={styles.brandLogo} />
        </Link>

        {/* Desktop Nav Pills */}
        <nav aria-label="التنقل الرئيسي" className={styles.navWrapper}>
          <ul className={styles.navList}>
            {NavHeader.map(({ path, name }) => (
              <li key={path} className={styles.navItem}>
                <NavLink
                  to={path}
                  end={path === "/"}
                  className={({ isActive }) =>
                    `${styles.navLink} ${isActive ? styles.active : ""}`
                  }
                >
                  {name}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Actions: Search + Cart + Account */}
        <div className={styles.actions}>
          <div className={styles.search}>
            <SearchIcon className={styles.searchIcon} />
            <input
              type="text"
              className={styles.searchInput}
              onChange={handleSearch}
              value={search}
              placeholder="ابحث في المنيو…"
              aria-label="بحث في المنيو"
            />
            {search && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={() => dispatch(setSearch(""))}
                aria-label="مسح البحث"
              >
                <CloseIcon sx={{ fontSize: 16 }} />
              </button>
            )}
          </div>

          <button
            type="button"
            className={`${styles.cartBtn} ${totalQty > 0 ? styles.cartBtnActive : ""}`}
            onClick={() => setShowSide((prev) => !prev)}
            aria-label="عرض السلة"
          >
            <ShoppingBagOutlinedIcon className={styles.cartIcon} />
            {totalQty > 0 && (
              <span key={totalQty} className={styles.cartCount}>
                {totalQty}
              </span>
            )}
          </button>

          {isLoggedIn ? (
            <div ref={menuRef} className={styles.accountWrap}>
              <button
                type="button"
                className={styles.accountTrigger}
                onClick={() =>
                  setMenuPath((prev) =>
                    prev === location.pathname ? null : location.pathname,
                  )
                }
                aria-label="قائمة الحساب"
                aria-expanded={menu}
              >
                <AccountCircleIcon className={styles.accountIcon} />
                <span className={styles.accountName}>
                  {user?.userName?.split(" ")[0] || "حسابي"}
                </span>
                <span className={styles.pointsPill}>
                  <StarsRoundedIcon sx={{ fontSize: 14 }} />
                  {Number(user?.points) || 0}
                </span>
              </button>
              <div className={`${styles.menuHeader} ${menu ? styles.menuShow : ""}`}>
                <div className={styles.dropdownPoints}>
                  <StarsRoundedIcon sx={{ fontSize: 17, color: "#ffa82e" }} />
                  <span>رصيدك: {Number(user?.points) || 0} نقطة</span>
                </div>
                {user?.role === "admin" && (
                  <Link
                    to="/admin"
                    className={styles.dropdownLink}
                    style={{ color: "#ffa82e", fontWeight: 700 }}
                    onClick={() => setMenuPath(null)}
                  >
                    لوحة تحكم الأدمن
                  </Link>
                )}
                <Link to="/acount" className={styles.dropdownLink} onClick={() => setMenuPath(null)}>
                  حسابي ونقاطي
                </Link>
                <Link to="/cart" className={styles.dropdownLink} onClick={() => setMenuPath(null)}>
                  سلة المشتريات
                </Link>
                <div className={styles.dropdownDivider} />
                <LogoutButton />
              </div>
            </div>
          ) : (
            <Link to="/login" className={styles.btnlogin}>
              تسجيل الدخول
            </Link>
          )}
        </div>
      </div>

      {/* Scroll Progress Hairline */}
      <div ref={progressRef} className={styles.progressBar} />
    </header>
  );
}

export default Header;
