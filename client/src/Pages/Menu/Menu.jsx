import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import {
  addToCart,
  decItem,
  incItem,
} from "../../features/cartSlice/cartSlice";
import { setSearch } from "../../features/SearchSlice/SearchSlice";
import { fetchProducts } from "../../apis/FetchProducts";
import { resolveMediaUrl } from "../../services/apiClient";
import ProductSkeleton from "../../Components/ProductSkeleton/ProductSkeleton";
import ProductOptions from "../../Components/ProductOptions/ProductOptions";
import {
  buildCartItem,
  currency,
  getCartKey,
  getPrice,
} from "../../Components/ProductOptions/productHelpers";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import LocalFireDepartmentRoundedIcon from "@mui/icons-material/LocalFireDepartmentRounded";
import styles from "./Menu.module.css";

function ProductCard({ prod }) {
  const dispatch = useDispatch();
  const [optionIndex, setOptionIndex] = useState(0);

  const cartKey = getCartKey(prod, optionIndex);
  const cartQty = useSelector(
    (state) =>
      state.cart.items.find((p) => p.cartKey === cartKey)?.quantity ?? 0,
  );
  const currentPrice = getPrice(prod, optionIndex);
  const isAvailable = prod.available !== false;

  return (
    <article className={styles.cardProduct} style={isAvailable ? undefined : { opacity: 0.6 }}>
      <Link to={`/productDetails/${prod.id}`} className={styles.mediaWrap}>
        <img
          src={resolveMediaUrl(prod.image)}
          alt={prod.name}
          loading="lazy"
          decoding="async"
          className={styles.cardImg}
        />
        <div className={styles.mediaGradient} />
        <span key={currentPrice} className={styles.priceBadge}>
          {isAvailable ? `${currentPrice} ${currency}` : "غير متاح"}
        </span>
      </Link>

      <div className={styles.cardBody}>
        <div className={styles.cardTop}>
          <h3 className={styles.cardTitle}>
            <Link to={`/productDetails/${prod.id}`}>{prod.name}</Link>
          </h3>
          <p className={styles.cardDesc}>{prod.description}</p>
        </div>

        <div className={styles.optionsSlot}>
          <ProductOptions
            options={prod.options}
            value={optionIndex}
            onChange={setOptionIndex}
            compact
          />
        </div>

        <div className={styles.cardFooter}>
          <div className={styles.priceInline}>
            <strong key={currentPrice}>{currentPrice}</strong>
            <span>{currency}</span>
          </div>

          <div className={styles.actionCluster}>
            {!isAvailable ? (
              <button
                type="button"
                className={styles.addBtn}
                disabled
                style={{ opacity: 0.55, cursor: "not-allowed" }}
              >
                <span>غير متاح حالياً</span>
              </button>
            ) : cartQty > 0 ? (
              <div className={styles.qtyStepper} aria-label="التحكم في الكمية">
                <button
                  type="button"
                  onClick={() => dispatch(decItem(cartKey))}
                  aria-label="تقليل الكمية"
                >
                  <RemoveRoundedIcon sx={{ fontSize: 16 }} />
                </button>
                <span key={cartQty} className={styles.qtyNum}>
                  {cartQty}
                </span>
                <button
                  type="button"
                  onClick={() => dispatch(incItem(cartKey))}
                  aria-label="زيادة الكمية"
                >
                  <AddRoundedIcon sx={{ fontSize: 16 }} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className={styles.addBtn}
                onClick={() =>
                  dispatch(addToCart(buildCartItem(prod, optionIndex)))
                }
              >
                <AddRoundedIcon sx={{ fontSize: 18 }} />
                <span>أضف للسلة</span>
              </button>
            )}

            <Link
              className={styles.detailsLink}
              to={`/productDetails/${prod.id}`}
              aria-label={`تفاصيل ${prod.name}`}
            >
              <span>التفاصيل</span>
              <ArrowBackRoundedIcon sx={{ fontSize: 15 }} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

// بيقسم منتجات القسم لمجموعات فرعية (زي: بطاطس / إضافات / صوصات في الفرايز بوكس)
function groupItems(items) {
  const groups = [];
  items.forEach((item) => {
    const name = item.group ?? null;
    let g = groups.find((x) => x.name === name);
    if (!g) {
      g = { name, items: [] };
      groups.push(g);
    }
    g.items.push(item);
  });
  return groups;
}

function Menu() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();

  const { items, categories, status, error } = useSelector(
    (state) => state.products,
  );
  const search = useSelector((state) => state.search.textSearch);
  const selectedCategory = Number(searchParams.get("category")) || "all";

  useEffect(() => {
    if (status === "idle") {
      dispatch(fetchProducts());
    }
  }, [dispatch, status]);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredProducts = items.filter((product) => {
    const categoryMatch =
      selectedCategory === "all" || product.categoryId === selectedCategory;
    const searchMatch =
      !normalizedSearch ||
      product.name.toLowerCase().includes(normalizedSearch) ||
      product.description.toLowerCase().includes(normalizedSearch);

    return categoryMatch && searchMatch;
  });

  const handleSelectCategory = (val) => {
    setSearchParams(val === "all" ? {} : { category: String(val) });
  };

  if (status === "loading" || status === "idle") {
    return (
      <div className={styles.page}>
        <div className={styles.menuHero}>
          <span className={styles.eyebrow}>جاري التحميل...</span>
          <h1 className={styles.heroTitle}>قائمة الطعام</h1>
        </div>
        <div className={styles.loadingGrid}>
          {Array.from({ length: 6 }).map((_, index) => (
            <ProductSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return <div className={styles.boxError}>{error}</div>;
  }

  const renderProducts = () => {
    if (filteredProducts.length === 0 && status === "succeeded") {
      return (
        <div className={styles.emptyState}>
          <div className={styles.emptyOrb}>
            <SearchRoundedIcon sx={{ fontSize: 36 }} />
          </div>
          <h3>مفيش منتجات مطابقة لـ "{search}"</h3>
          <p>جرّب تبحث باسم تاني أو اعرض كل الأصناف</p>
          <button
            type="button"
            className={styles.resetBtn}
            onClick={() => {
              dispatch(setSearch(""));
              handleSelectCategory("all");
            }}
          >
            عرض المنيو بالكامل
          </button>
        </div>
      );
    }

    return categories.map((cat) => {
      const catItems = filteredProducts.filter((p) => p.categoryId === cat.id);
      if (catItems.length === 0) return null;

      return (
        <section key={cat.id} className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitleWrap}>
              <span className={styles.sectionBar} />
              <div>
                <h2 className={styles.sectionTitle}>{cat.name}</h2>
                {cat.subtitle && (
                  <span className={styles.sectionSubtitle}>{cat.subtitle}</span>
                )}
              </div>
            </div>
            <span className={styles.sectionCount}>{catItems.length} صنف</span>
          </div>

          {groupItems(catItems).map((group) => (
            <div key={group.name ?? "main"} className={styles.groupBlock}>
              {group.name && (
                <div className={styles.groupHeader}>
                  <LocalFireDepartmentRoundedIcon
                    sx={{ fontSize: 18, color: "#f5820b" }}
                  />
                  <h3 className={styles.groupTitle}>{group.name}</h3>
                  <span className={styles.groupLine} />
                </div>
              )}

              <div className={styles.productsGrid}>
                {group.items.map((prod) => (
                  <ProductCard key={prod.id} prod={prod} />
                ))}
              </div>
            </div>
          ))}
        </section>
      );
    });
  };

  return (
    <div className={styles.page}>
      {/* Compact Editorial Menu Header */}
      <div className={styles.menuHero}>
        <span className={styles.eyebrow}>
          <LocalFireDepartmentRoundedIcon sx={{ fontSize: 15 }} />
          <span>أكل بطعم مختلف</span>
        </span>
        <h1 className={styles.heroTitle}>المنيو الكامل</h1>
        <p className={styles.heroSub}>
          اختار السندوتش أو الفطيرة سادة أو بالموتزاريلا، وكمّل طلبك بفرايز بوكس
          ومشروبك المفضل
        </p>

        {/* Inline Live Search (especially handy on mobile) */}
        <div className={styles.searchWrap}>
          <SearchRoundedIcon className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            value={search}
            onChange={(e) => dispatch(setSearch(e.target.value))}
            placeholder="دور على استربس، شاورما، نوتيلا، فرايز..."
            aria-label="ابحث في المنيو"
          />
          {search && (
            <button
              type="button"
              className={styles.searchClear}
              onClick={() => dispatch(setSearch(""))}
              aria-label="مسح البحث"
            >
              <CloseRoundedIcon sx={{ fontSize: 16 }} />
            </button>
          )}
        </div>
      </div>

      {/* Sticky Glass Category Rail */}
      {status === "succeeded" && (
        <div className={styles.stickyRail}>
          <div className={styles.railInner} role="tablist" aria-label="أقسام المنيو">
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === "all"}
              className={`${styles.catPill} ${
                selectedCategory === "all" ? styles.catPillActive : ""
              }`}
              onClick={() => handleSelectCategory("all")}
            >
              الكل ({items.length})
            </button>

            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat.id}
                className={`${styles.catPill} ${
                  selectedCategory === cat.id ? styles.catPillActive : ""
                }`}
                onClick={() => handleSelectCategory(cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sections & Cards */}
      <div className={styles.menuSections}>{renderProducts()}</div>
    </div>
  );
}

export default Menu;
