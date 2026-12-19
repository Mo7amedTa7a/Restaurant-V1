import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router";
import Swal from "sweetalert2";
import {
  clearCart,
  decItem,
  incItem,
  removeCart,
} from "../../features/cartSlice/cartSlice";
import {
  currency,
  getCartName,
} from "../../Components/ProductOptions/productHelpers";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import styles from "./Cart.module.css";

const Cart = () => {
  const dispatch = useDispatch();
  const items = useSelector((state) => state.cart.items);
  const [coupon, setCoupon] = useState("");
  const [couponNote, setCouponNote] = useState("");

  const totalItems = items.reduce((total, product) => {
    return total + product.quantity;
  }, 0);

  const subtotal = items.reduce((total, product) => {
    return total + Number(product.price) * product.quantity;
  }, 0);

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    if (!coupon.trim()) {
      setCouponNote("اكتب كود الخصم الأول");
      return;
    }
    setCouponNote("كود الخصم غير متاح حالياً");
  };

  const handleCheckout = async () => {
    if (items.length === 0) return;
    const result = await Swal.fire({
      title: "تأكيد الطلب",
      html: `<p style="margin:0;color:#b7ada3">إجمالي طلبك (${totalItems} صنف): <strong style="color:#ffa82e">${subtotal} ${currency}</strong></p>`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "تأكيد الطلب",
      cancelButtonText: "إلغاء",
      confirmButtonColor: "#f5820b",
      cancelButtonColor: "#3a3530",
    });

    if (result.isConfirmed) {
      dispatch(clearCart());
      Swal.fire({
        title: "تم استلام طلبك بنجاح!",
        text: "بنجهّز طلبك دلوقتي وهيكون عندك في أسرع وقت.",
        icon: "success",
        confirmButtonText: "تمام",
        confirmButtonColor: "#f5820b",
      });
    }
  };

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

            <form className={styles.couponBox} onSubmit={handleApplyCoupon}>
              <label htmlFor="coupon">
                <LocalOfferOutlinedIcon sx={{ fontSize: 16, color: "#f5820b" }} />
                <span>عندك كود خصم؟</span>
              </label>

              <div className={styles.couponInput}>
                <input
                  id="coupon"
                  type="text"
                  value={coupon}
                  onChange={(e) => {
                    setCoupon(e.target.value);
                    setCouponNote("");
                  }}
                  placeholder="اكتب كود الخصم"
                />

                <button type="submit">تطبيق</button>
              </div>
              {couponNote && <span className={styles.couponNote}>{couponNote}</span>}
            </form>

            <div className={styles.totalRow}>
              <span>الإجمالي</span>
              <strong>
                {subtotal} {currency}
              </strong>
            </div>

            <button
              type="button"
              className={styles.checkoutButton}
              onClick={handleCheckout}
            >
              إتمام الطلب
            </button>
          </aside>
        </div>
      )}
    </div>
  );
};

export default Cart;