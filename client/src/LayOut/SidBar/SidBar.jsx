import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router";
import {
  decItem,
  incItem,
  removeCart,
} from "../../features/cartSlice/cartSlice";
import {
  currency,
  getCartName,
} from "../../Components/ProductOptions/productHelpers";
import styles from "./SidBar.module.css";

export default function SidBar({ onClose }) {
  const { items } = useSelector((state) => state.cart);
  const dispatch = useDispatch();

  const isEmpty = items.length === 0;
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0,
  );

  return (
    <div className={styles.sheet}>
      {/* Mobile drag handle */}
      <div className={styles.handleWrap}>
        <span className={styles.handle} />
      </div>

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <span className={styles.iconBox}>
            <ShoppingBagOutlinedIcon sx={{ fontSize: 20 }} />
          </span>
          <div>
            <h3>طلبك الحالي</h3>
            <p>{totalQty > 0 ? `${totalQty} أصناف في السلة` : "السلة فاضية"}</p>
          </div>
        </div>

        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          aria-label="إغلاق السلة"
        >
          <CloseRoundedIcon sx={{ fontSize: 20 }} />
        </button>
      </div>

      {/* Items List */}
      <div className={styles.body}>
        {isEmpty ? (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>
              <ShoppingBagOutlinedIcon sx={{ fontSize: 42 }} />
            </div>
            <h4>السلة فاضية دلوقتي</h4>
            <p>اختار سندوتشاتك وفطائرك المفضلة من المنيو</p>
            <Link to="/menu" className={styles.emptyCta} onClick={onClose}>
              تصفح المنيو
            </Link>
          </div>
        ) : (
          <div className={styles.list}>
            {items.map((prod) => (
              <div key={prod.cartKey} className={styles.item}>
                <img
                  src={prod.image}
                  alt={prod.name}
                  className={styles.thumb}
                  loading="lazy"
                />

                <div className={styles.info}>
                  <div className={styles.topRow}>
                    <h4 className={styles.name}>{getCartName(prod)}</h4>
                    <button
                      type="button"
                      className={styles.removeBtn}
                      onClick={() => dispatch(removeCart(prod.cartKey))}
                      aria-label={`حذف ${prod.name}`}
                    >
                      <DeleteOutlineRoundedIcon sx={{ fontSize: 18 }} />
                    </button>
                  </div>

                  <div className={styles.bottomRow}>
                    <span className={styles.price}>
                      {Number(prod.price) * prod.quantity} {currency}
                    </span>

                    <div className={styles.stepper}>
                      <button
                        type="button"
                        onClick={() => dispatch(decItem(prod.cartKey))}
                        aria-label="تقليل الكمية"
                      >
                        −
                      </button>
                      <span>{prod.quantity}</span>
                      <button
                        type="button"
                        onClick={() => dispatch(incItem(prod.cartKey))}
                        aria-label="زيادة الكمية"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Checkout Bar */}
      {!isEmpty && (
        <div className={styles.footer}>
          <div className={styles.totalRow}>
            <span>الإجمالي</span>
            <strong>
              {subtotal} {currency}
            </strong>
          </div>

          <Link to="/checkout" className={styles.checkoutLink} onClick={onClose}>
            <span>إتمام الطلب الآن</span>
            <ArrowBackRoundedIcon sx={{ fontSize: 20 }} />
          </Link>
          <Link to="/cart" className={styles.viewCartLink} onClick={onClose}>
            تعديل السلة
          </Link>
        </div>
      )}
    </div>
  );
}
