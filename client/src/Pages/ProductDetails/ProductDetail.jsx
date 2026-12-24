import { useState } from "react";
import useFetchGetProduct from "../../Hooks/FetchGetProduct/FetchGetProduct";
import { resolveMediaUrl } from "../../services/apiClient";
import { Link, useParams } from "react-router";
import styles from "./ProductDetails.module.css";
import { useDispatch, useSelector } from "react-redux";
import {
  addToCart,
  decItem,
  incItem,
} from "../../features/cartSlice/cartSlice";
import ProductOptions from "../../Components/ProductOptions/ProductOptions";
import {
  buildCartItem,
  currency,
  getCartKey,
  getPrice,
} from "../../Components/ProductOptions/productHelpers";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";

const ProductDetail = () => {
  const dispatch = useDispatch();
  const { items } = useSelector((state) => state.cart);
  const categories = useSelector((state) => state.products.categories);

  const { id } = useParams();
  const { selectProduct, loading, error } = useFetchGetProduct(id);
  const [selection, setSelection] = useState({ id, index: 0 });
  const optionIndex = selection.id === id ? selection.index : 0;
  const setOptionIndex = (index) => setSelection({ id, index });

  if (loading) {
    return <div className={styles.loading}>جاري التحميل......</div>;
  }

  if (error) {
    return <div className={styles.error}>{error}</div>;
  }

  if (!selectProduct) {
    return (
      <div className={styles.notFoundWrap}>
        <h2 className={styles.notProduct}>المنتج غير موجود</h2>
        <Link to="/menu" className={styles.backPill}>
          الرجوع للمنيو
        </Link>
      </div>
    );
  }

  const category = categories.find((c) => c.id === selectProduct.categoryId);
  const cartKey = getCartKey(selectProduct, optionIndex);
  const cartItem = items.find((item) => item.cartKey === cartKey);
  const currentPrice = getPrice(selectProduct, optionIndex);

  return (
    <div className={styles.boxProduct}>
      <div className={styles.shell}>
        <Link to="/menu" className={styles.backLink}>
          <ArrowForwardRoundedIcon sx={{ fontSize: 18 }} />
          <span>الرجوع للمنيو</span>
        </Link>

        <div className={styles.cardProduct}>
          <div className={styles.imageContainer}>
            <img
              className={styles.imgCard}
              src={resolveMediaUrl(selectProduct.image)}
              alt={selectProduct.name}
              loading="lazy"
              decoding="async"
            />
            {category && (
              <span className={styles.catBadge}>
                <LocalOfferOutlinedIcon sx={{ fontSize: 15 }} />
                <span>
                  {selectProduct.group
                    ? `${category.name} • ${selectProduct.group}`
                    : category.name}
                </span>
              </span>
            )}
          </div>

          <div className={styles.productInfo}>
            <div className={styles.availabilityRow}>
              <span
                className={
                  selectProduct.available
                    ? styles.availBadge
                    : styles.unavailBadge
                }
              >
                <span className={styles.statusDot} />
                {selectProduct.available ? "متاح الآن" : "غير متاح"}
              </span>
            </div>

            <h1 className={styles.productName}>{selectProduct.name}</h1>

            <p className={styles.productDescription}>
              {selectProduct.description}
            </p>

            {selectProduct.options && (
              <div className={styles.optionsBlock}>
                <span className={styles.optionsTitle}>اختار الإضافة:</span>
                <ProductOptions
                  options={selectProduct.options}
                  value={optionIndex}
                  onChange={setOptionIndex}
                />
              </div>
            )}

            <div className={styles.details}>
              <div className={styles.detailItem}>
                <span className={styles.label}>السعر</span>
                <strong key={currentPrice} className={styles.textPrice}>
                  {currentPrice} {currency}
                </strong>
              </div>

              <div className={styles.detailItem}>
                <span className={styles.label}>القسم</span>
                <strong className={styles.value}>
                  {selectProduct.group
                    ? `${category?.name} - ${selectProduct.group}`
                    : category?.name}
                </strong>
              </div>
            </div>

            <div className={styles.ctaRow}>
              {selectProduct.available === false ? (
                <button
                  type="button"
                  className={styles.buttonInCard}
                  disabled
                  style={{ opacity: 0.55, cursor: "not-allowed" }}
                >
                  <span>هذا الصنف غير متاح حالياً</span>
                </button>
              ) : cartItem ? (
                <div className={styles.qtyControl}>
                  <button
                    type="button"
                    onClick={() => dispatch(decItem(cartKey))}
                    aria-label="تقليل الكمية"
                  >
                    <RemoveRoundedIcon sx={{ fontSize: 20 }} />
                  </button>
                  <span key={cartItem.quantity}>{cartItem.quantity}</span>
                  <button
                    type="button"
                    onClick={() => dispatch(incItem(cartKey))}
                    aria-label="زيادة الكمية"
                  >
                    <AddRoundedIcon sx={{ fontSize: 20 }} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className={styles.buttonInCard}
                  onClick={() =>
                    dispatch(
                      addToCart(buildCartItem(selectProduct, optionIndex)),
                    )
                  }
                >
                  <ShoppingBagOutlinedIcon sx={{ fontSize: 20 }} />
                  <span>أضف للسلة - {currentPrice} {currency}</span>
                </button>
              )}

              {cartItem && (
                <Link to="/cart" className={styles.goCartBtn}>
                  عرض السلة
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
