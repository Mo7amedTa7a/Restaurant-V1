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
import {
  LOYALTY_CONFIG,
  calculateEarnedPoints,
  canRedeemFreeOrder,
} from "../../config/loyaltyConfig";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import StarsRoundedIcon from "@mui/icons-material/StarsRounded";
import LocalAtmRoundedIcon from "@mui/icons-material/LocalAtmRounded";
import styles from "./Cart.module.css";

const Cart = () => {
  const dispatch = useDispatch();
  const items = useSelector((state) => state.cart.items);
  const { user, isLoggedIn } = useSelector((state) => state.auth);

  const totalItems = items.reduce((total, product) => {
    return total + product.quantity;
  }, 0);

  const subtotal = items.reduce((total, product) => {
    return total + Number(product.price) * product.quantity;
  }, 0);

  const userPoints = Number(user?.points) || 0;
  const earnedPoints = calculateEarnedPoints(subtotal);
  const hasFreeOrder = isLoggedIn && canRedeemFreeOrder(userPoints);

  return (
    <div className={styles.cartPage}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>سلة المشتريات</h1>
          <p className={styles.subtitle}>
            {totalItems > 0
              ? `عندك ${totalItems} أصناف جاهزين للتأكيد`
              : "لسه ما ضفتش أصناف لطلبك"}
          </p>
        </div>

        <Link to="/menu" className={styles.continueLink}>
          <span>إضافة أصناف من المنيو</span>
          <ArrowBackRoundedIcon sx={{ fontSize: 18 }} />
        </Link>
      </div>

      {items.length === 0 ? (
        <div className={styles.emptyBox}>
          <div className={styles.emptyOrb}>
            <ShoppingBagOutlinedIcon sx={{ fontSize: 46 }} />
          </div>
          <h3>السلة فاضية</h3>
          <p>تصفح المنيو واختار السندوتشات والفطائر اللي بتحبها</p>
          <Link to="/menu" className={styles.emptyBtn}>
            تصفح المنيو الآن
          </Link>
        </div>
      ) : (
        <div className={styles.cartContainer}>
          {/* Products */}
          <div className={styles.productsContainer}>
            {items.map((prod) => (
              <article key={prod.cartKey} className={styles.productCard}>
                <Link
                  to={`/productDetails/${prod.productId}`}
                  className={styles.imgWrap}
                >
                  <img
                    src={prod.image}
                    alt={prod.name}
                    className={styles.productImage}
                    loading="lazy"
                  />
                </Link>

                <div className={styles.cardContent}>
                  <div className={styles.cardTopRow}>
                    <div>
                      <h3 className={styles.productName}>
                        {getCartName(prod)}
                      </h3>
                      <span className={styles.unitPrice}>
                        سعر القطعة: {prod.price} {currency}
                      </span>
                    </div>

                    <button
                      type="button"
                      className={styles.removeButton}
                      onClick={() => dispatch(removeCart(prod.cartKey))}
                      aria-label={`حذف ${prod.name}`}
                    >
                      <DeleteOutlineRoundedIcon sx={{ fontSize: 18 }} />
                      <span>حذف</span>
                    </button>
                  </div>

                  <div className={styles.cardBottomRow}>
                    <div className={styles.quantityControl}>
                      <button
                        type="button"
                        className={styles.quantityButton}
                        onClick={() => dispatch(decItem(prod.cartKey))}
                        aria-label="تقليل الكمية"
                      >
                        <RemoveRoundedIcon sx={{ fontSize: 17 }} />
                      </button>

                      <span className={styles.quantity}>{prod.quantity}</span>

                      <button
                        type="button"
                        className={styles.quantityButton}
                        onClick={() => dispatch(incItem(prod.cartKey))}
                        aria-label="زيادة الكمية"
                      >
                        <AddRoundedIcon sx={{ fontSize: 17 }} />
                      </button>
                    </div>

                    <div className={styles.lineEnd}>
                      <strong className={styles.productPrice}>
                        {Number(prod.price) * prod.quantity} {currency}
                      </strong>
                      <Link
                        className={styles.detailsLink}
                        to={`/productDetails/${prod.productId}`}
                      >
                        التفاصيل ←
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Cart Summary */}
          <aside className={styles.summary}>
            <h2 className={styles.summaryTitle}>ملخص الطلب</h2>

            <div className={styles.summaryRow}>
              <span>عدد الأصناف</span>
              <strong>{totalItems}</strong>
            </div>

            <div className={styles.summaryRow}>
              <span>المجموع الفرعي</span>
              <strong>
                {subtotal} {currency}
              </strong>
            </div>

            <div className={styles.summaryRow}>
              <span>طريقة الدفع</span>
              <strong className={styles.codTag}>
                <LocalAtmRoundedIcon sx={{ fontSize: 16 }} />
                كاش للدليفري
              </strong>
            </div>

            {/* Loyalty Points Hint */}
            <div className={styles.pointsBox}>
              <StarsRoundedIcon sx={{ fontSize: 20, color: "#ffa82e" }} />
              {isLoggedIn ? (
                hasFreeOrder ? (
                  <p>
                    <strong>مبروك!</strong> معاك {userPoints} نقطة — تقدر تفعّل{" "}
                    <strong>أوردر مجاني</strong> في الخطوة الجاية!
                  </p>
                ) : (
                  <p>
                    هتكسب <strong>+{earnedPoints} نقطة</strong> من الطلب ده
                    (رصيدك: {userPoints} / {LOYALTY_CONFIG.FREE_ORDER_POINTS})
                  </p>
                )
              ) : (
                <p>
                  <Link to="/login" state={{ from: "/cart" }}>
                    سجّل دخولك
                  </Link>{" "}
                  واكسب <strong>+{earnedPoints} نقطة</strong> لأوردر مجاني — أو
                  كمّل الطلب كضيف عادي بدون تسجيل.
                </p>
              )}
            </div>

            <div className={styles.totalRow}>
              <span>الإجمالي</span>
              <strong>
                {subtotal} {currency}
              </strong>
            </div>

            <Link to="/checkout" className={styles.checkoutButton}>
              <span>متابعة وكتابة العنوان</span>
              <ArrowBackRoundedIcon sx={{ fontSize: 19 }} />
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
};

export default Cart;
