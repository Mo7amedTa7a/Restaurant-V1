import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import apiClient, {
  getErrorMessage,
  resolveMediaUrl,
} from "../../../services/apiClient";
import { invalidateMenu } from "../../../features/Products/ProductsSlice";
import { compressImageToDataUrl } from "../../../utils/compressImage";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import styles from "../AdminDashboard.module.css";

const EMPTY_PRODUCT = {
  id: null,
  name: "",
  description: "",
  categoryId: 1,
  group: "",
  price: 50,
  image: "",
  imagePublicId: "",
  available: true,
  hasOptions: false,
  options: [
    { label: "سادة", price: 50 },
    { label: "موتزاريلا", price: 60 },
  ],
};

const EMPTY_CATEGORY = {
  id: null,
  name: "",
  subtitle: "",
  order: 1,
};

export default function MenuTab({ refreshTick, showToast }) {
  const dispatch = useDispatch();
  const [subTab, setSubTab] = useState("products");
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [catFilter, setCatFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Product modal
  const [productModal, setProductModal] = useState(false);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Category modal
  const [categoryModal, setCategoryModal] = useState(false);
  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY);
  const [savingCategory, setSavingCategory] = useState(false);

  const loadMenu = useCallback(async () => {
    try {
      const { data } = await apiClient.get("/admin/menu");
      setCategories(data.categories || []);
      setProducts(data.products || []);
    } catch (err) {
      showToast(getErrorMessage(err, "فشل تحميل المنيو"), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    apiClient
      .get("/admin/menu")
      .then(({ data }) => {
        if (!active) return;
        setCategories(data.categories || []);
        setProducts(data.products || []);
      })
      .catch((err) => {
        if (active) showToast(getErrorMessage(err, "فشل تحميل المنيو"), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick, showToast]);

  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  const filteredProducts = products.filter((p) => {
    if (catFilter !== "all" && Number(p.categoryId) !== Number(catFilter)) {
      return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  // ===== Product Handlers =====
  const openAddProduct = () => {
    setProductForm({
      ...EMPTY_PRODUCT,
      categoryId: categories[0]?.id || 1,
      options: [
        { label: "سادة", price: 50 },
        { label: "موتزاريلا", price: 60 },
      ],
    });
    setProductModal(true);
  };

  const openEditProduct = (prod) => {
    const hasOpts = Array.isArray(prod.options) && prod.options.length > 0;
    setProductForm({
      id: prod.id,
      name: prod.name || "",
      description: prod.description || "",
      categoryId: prod.categoryId,
      group: prod.group || "",
      price: Number(prod.price) || 0,
      image: prod.image || "",
      imagePublicId: prod.imagePublicId || "",
      available: prod.available !== false,
      hasOptions: hasOpts,
      options: hasOpts
        ? prod.options.map((o) => ({ label: o.label, price: o.price }))
        : [
            { label: "سادة", price: Number(prod.price) || 50 },
            { label: "موتزاريلا", price: (Number(prod.price) || 50) + 10 },
          ],
    });
    setProductModal(true);
  };

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, {
        maxWidth: 1000,
        quality: 0.84,
      });
      const { data } = await apiClient.post("/admin/upload", {
        folder: "menu",
        dataUrl,
      });
      setProductForm((prev) => ({
        ...prev,
        image: data.url,
        imagePublicId: data.publicId || "",
      }));
      showToast("تم رفع الصورة إلى Cloudinary بنجاح");
    } catch (err) {
      showToast(getErrorMessage(err, "فشل رفع الصورة"), "error");
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const payload = {
        name: productForm.name,
        description: productForm.description,
        categoryId: Number(productForm.categoryId),
        group: productForm.group.trim() || undefined,
        image: productForm.image,
        imagePublicId: productForm.imagePublicId || "",
        available: productForm.available,
        price: Number(productForm.price) || 0,
        options: productForm.hasOptions
          ? productForm.options.filter((o) => o.label.trim())
          : undefined,
      };

      if (productForm.id) {
        await apiClient.put(`/admin/products/${productForm.id}`, payload);
        showToast("تم تعديل الصنف بنجاح");
      } else {
        await apiClient.post("/admin/products", payload);
        showToast("تمت إضافة الصنف بنجاح");
      }

      setProductModal(false);
      dispatch(invalidateMenu());
      loadMenu();
    } catch (err) {
      showToast(getErrorMessage(err, "فشل حفظ الصنف"), "error");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleAvailable = async (prod) => {
    try {
      await apiClient.patch(`/admin/products/${prod.id}/toggle`);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === prod.id ? { ...p, available: p.available === false } : p,
        ),
      );
      dispatch(invalidateMenu());
      showToast(
        prod.available === false
          ? `تم تفعيل "${prod.name}" في المنيو`
          : `تم إيقاف "${prod.name}" مؤقتاً`,
      );
    } catch (err) {
      showToast(getErrorMessage(err, "فشل تغيير حالة الصنف"), "error");
    }
  };

  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`هل أنت متأكد من حذف الصنف "${prod.name}"؟`)) return;
    try {
      await apiClient.delete(`/admin/products/${prod.id}`);
      setProducts((prev) => prev.filter((p) => p.id !== prod.id));
      dispatch(invalidateMenu());
      showToast(`تم حذف "${prod.name}"`);
    } catch (err) {
      showToast(getErrorMessage(err, "فشل حذف الصنف"), "error");
    }
  };

  // ===== Category Handlers =====
  const openAddCategory = () => {
    setCategoryForm({
      id: null,
      name: "",
      subtitle: "",
      order: categories.length + 1,
    });
    setCategoryModal(true);
  };

  const openEditCategory = (cat) => {
    setCategoryForm({
      id: cat.id,
      name: cat.name || "",
      subtitle: cat.subtitle || "",
      order: cat.order ?? cat.id,
    });
    setCategoryModal(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setSavingCategory(true);
    try {
      const payload = {
        name: categoryForm.name,
        subtitle: categoryForm.subtitle,
        order: Number(categoryForm.order) || 1,
      };
      if (categoryForm.id) {
        await apiClient.put(`/admin/categories/${categoryForm.id}`, payload);
        showToast("تم تعديل القسم بنجاح");
      } else {
        await apiClient.post("/admin/categories", payload);
        showToast("تمت إضافة القسم بنجاح");
      }
      setCategoryModal(false);
      dispatch(invalidateMenu());
      loadMenu();
    } catch (err) {
      showToast(getErrorMessage(err, "فشل حفظ القسم"), "error");
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`حذف القسم "${cat.name}"؟`)) return;
    try {
      await apiClient.delete(`/admin/categories/${cat.id}`);
      dispatch(invalidateMenu());
      loadMenu();
      showToast(`تم حذف القسم "${cat.name}"`);
    } catch (err) {
      showToast(getErrorMessage(err, "فشل حذف القسم"), "error");
    }
  };

  return (
    <div>
      {/* Sub-tabs & Action Bar */}
      <div className={styles.panel}>
        <div className={styles.panelHeader} style={{ marginBottom: 0 }}>
          <div className={styles.filterRow}>
            <button
              type="button"
              className={`${styles.pillBtn} ${
                subTab === "products" ? styles.pillBtnActive : ""
              }`}
              onClick={() => setSubTab("products")}
            >
              الأصناف ({products.length})
            </button>
            <button
              type="button"
              className={`${styles.pillBtn} ${
                subTab === "categories" ? styles.pillBtnActive : ""
              }`}
              onClick={() => setSubTab("categories")}
            >
              الأقسام ({categories.length})
            </button>
          </div>

          {subTab === "products" ? (
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={openAddProduct}
            >
              <AddRoundedIcon sx={{ fontSize: 19 }} />
              <span>إضافة صنف جديد</span>
            </button>
          ) : (
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={openAddCategory}
            >
              <AddRoundedIcon sx={{ fontSize: 19 }} />
              <span>إضافة قسم جديد</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className={styles.emptyState}>جاري تحميل المنيو...</div>
      ) : subTab === "products" ? (
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.filterRow}>
              <button
                type="button"
                className={`${styles.pillBtn} ${
                  catFilter === "all" ? styles.pillBtnActive : ""
                }`}
                onClick={() => setCatFilter("all")}
              >
                كل الأقسام
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`${styles.pillBtn} ${
                    String(catFilter) === String(c.id) ? styles.pillBtnActive : ""
                  }`}
                  onClick={() => setCatFilter(c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <input
              type="text"
              className={`${styles.input} ${styles.searchInput}`}
              placeholder="ابحث عن صنف..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>الصورة</th>
                  <th>الصنف</th>
                  <th>القسم</th>
                  <th>السعر / الخيارات</th>
                  <th>التوفر</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((prod) => (
                  <tr key={prod.id}>
                    <td>
                      <img
                        src={resolveMediaUrl(prod.image)}
                        alt={prod.name}
                        className={styles.thumb}
                        loading="lazy"
                      />
                    </td>
                    <td>
                      <strong>{prod.name}</strong>
                      {prod.group && (
                        <span
                          className={`${styles.badge} ${styles.badgeMuted}`}
                          style={{ marginRight: 6 }}
                        >
                          {prod.group}
                        </span>
                      )}
                      {prod.description && (
                        <div style={{ fontSize: 12, color: "#9e9488", maxWidth: 260 }}>
                          {prod.description}
                        </div>
                      )}
                    </td>
                    <td>{catMap.get(prod.categoryId) || `#${prod.categoryId}`}</td>
                    <td>
                      {Array.isArray(prod.options) && prod.options.length > 0 ? (
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {prod.options.map((o, i) => (
                            <span
                              key={i}
                              className={`${styles.badge} ${styles.badgeAmber}`}
                            >
                              {o.label}: {o.price} ج
                            </span>
                          ))}
                        </div>
                      ) : (
                        <strong>{prod.price} جنيه</strong>
                      )}
                    </td>
                    <td>
                      <label className={styles.switch} title="تبديل التوفر">
                        <input
                          type="checkbox"
                          checked={prod.available !== false}
                          onChange={() => handleToggleAvailable(prod)}
                        />
                        <span className={styles.slider} />
                      </label>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className={`${styles.btnSecondary} ${styles.btnSmall}`}
                          onClick={() => openEditProduct(prod)}
                        >
                          <EditRoundedIcon sx={{ fontSize: 15 }} />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          className={`${styles.btnDanger} ${styles.btnSmall}`}
                          onClick={() => handleDeleteProduct(prod)}
                        >
                          <DeleteOutlineRoundedIcon sx={{ fontSize: 15 }} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className={styles.panel}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>الترتيب</th>
                  <th>اسم القسم</th>
                  <th>وصف فرعي</th>
                  <th>عدد الأصناف</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => {
                  const count = products.filter(
                    (p) => p.categoryId === cat.id,
                  ).length;
                  return (
                    <tr key={cat.id}>
                      <td>{cat.order ?? cat.id}</td>
                      <td>
                        <strong>{cat.name}</strong>
                      </td>
                      <td style={{ color: "#9e9488" }}>{cat.subtitle || "—"}</td>
                      <td>
                        <span className={`${styles.badge} ${styles.badgeAmber}`}>
                          {count} صنف
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            className={`${styles.btnSecondary} ${styles.btnSmall}`}
                            onClick={() => openEditCategory(cat)}
                          >
                            <EditRoundedIcon sx={{ fontSize: 15 }} />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            className={`${styles.btnDanger} ${styles.btnSmall}`}
                            onClick={() => handleDeleteCategory(cat)}
                          >
                            <DeleteOutlineRoundedIcon sx={{ fontSize: 15 }} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Add/Edit Modal */}
      {productModal && (
        <div
          className={styles.modalBackdrop}
          onClick={() => setProductModal(false)}
        >
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>{productForm.id ? "تعديل الصنف" : "إضافة صنف جديد"}</h3>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setProductModal(false)}
              >
                <CloseRoundedIcon sx={{ fontSize: 19 }} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className={styles.formGrid}>
              <div className={styles.field}>
                <label>اسم الصنف *</label>
                <input
                  type="text"
                  className={styles.input}
                  value={productForm.name}
                  onChange={(e) =>
                    setProductForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                />
              </div>

              <div className={styles.field}>
                <label>القسم *</label>
                <select
                  className={styles.select}
                  value={productForm.categoryId}
                  onChange={(e) =>
                    setProductForm((p) => ({
                      ...p,
                      categoryId: Number(e.target.value),
                    }))
                  }
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className={`${styles.field} ${styles.fullSpan}`}>
                <label>الوصف / المكونات</label>
                <textarea
                  rows={2}
                  className={styles.textarea}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="مثال: استربس، بطاطس، لانشون، رومي"
                />
              </div>

              <div className={styles.field}>
                <label>تصنيف فرعي (اختياري)</label>
                <input
                  type="text"
                  className={styles.input}
                  value={productForm.group}
                  onChange={(e) =>
                    setProductForm((p) => ({ ...p, group: e.target.value }))
                  }
                  placeholder="مثال: صوصات أو إضافات (لفرايز بوكس)"
                />
              </div>

              {!productForm.hasOptions && (
                <div className={styles.field}>
                  <label>السعر (جنيه) *</label>
                  <input
                    type="number"
                    min="0"
                    className={styles.input}
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, price: e.target.value }))
                    }
                    required
                  />
                </div>
              )}

              {/* Options Toggle */}
              <div className={`${styles.toggleRow} ${styles.fullSpan}`}>
                <div>
                  <strong>الصنف له اختيارات أسعار (مثل: سادة / موتزاريلا)</strong>
                  <span>فعّل هذا الخيار لو الصنف له أكثر من حجم أو إضافة بسعر مختلف</span>
                </div>
                <label className={styles.switch}>
                  <input
                    type="checkbox"
                    checked={productForm.hasOptions}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        hasOptions: e.target.checked,
                      }))
                    }
                  />
                  <span className={styles.slider} />
                </label>
              </div>

              {productForm.hasOptions && (
                <div
                  className={styles.fullSpan}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    padding: 12,
                    borderRadius: 12,
                    background: "#0d0b09",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  {productForm.options.map((opt, idx) => (
                    <div
                      key={idx}
                      style={{ display: "flex", gap: 8, alignItems: "center" }}
                    >
                      <input
                        type="text"
                        className={styles.input}
                        placeholder="الاسم (مثلاً: سادة)"
                        value={opt.label}
                        onChange={(e) =>
                          setProductForm((p) => {
                            const next = [...p.options];
                            next[idx] = { ...next[idx], label: e.target.value };
                            return { ...p, options: next };
                          })
                        }
                      />
                      <input
                        type="number"
                        min="0"
                        className={styles.input}
                        style={{ maxWidth: 120 }}
                        placeholder="السعر"
                        value={opt.price}
                        onChange={(e) =>
                          setProductForm((p) => {
                            const next = [...p.options];
                            next[idx] = {
                              ...next[idx],
                              price: Number(e.target.value) || 0,
                            };
                            return { ...p, options: next };
                          })
                        }
                      />
                      {productForm.options.length > 1 && (
                        <button
                          type="button"
                          className={`${styles.btnDanger} ${styles.btnSmall}`}
                          onClick={() =>
                            setProductForm((p) => ({
                              ...p,
                              options: p.options.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          حذف
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    className={`${styles.btnSecondary} ${styles.btnSmall}`}
                    style={{ alignSelf: "flex-start" }}
                    onClick={() =>
                      setProductForm((p) => ({
                        ...p,
                        options: [...p.options, { label: "", price: 0 }],
                      }))
                    }
                  >
                    + إضافة خيار سعر جديد
                  </button>
                </div>
              )}

              {/* Image Upload + URL (Cloudinary) */}
              <div className={`${styles.field} ${styles.fullSpan}`}>
                <label>صورة الصنف (رفع مباشر إلى Cloudinary أو رابط)</label>
                <div
                  style={{
                    display: "flex",
                    gap: 12,
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  {productForm.image && (
                    <img
                      src={resolveMediaUrl(productForm.image)}
                      alt="معاينة"
                      className={styles.previewImg}
                    />
                  )}
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                    <input
                      type="text"
                      className={styles.input}
                      dir="ltr"
                      placeholder="https://res.cloudinary.com/..."
                      value={productForm.image}
                      onChange={(e) =>
                        setProductForm((p) => ({
                          ...p,
                          image: e.target.value,
                          imagePublicId: "",
                        }))
                      }
                    />
                    <label
                      className={`${styles.btnSecondary} ${styles.btnSmall}`}
                      style={{ alignSelf: "flex-start", cursor: "pointer" }}
                    >
                      <CloudUploadRoundedIcon sx={{ fontSize: 17 }} />
                      <span>
                        {uploadingImg
                          ? "جاري الرفع إلى Cloudinary..."
                          : "رفع صورة إلى Cloudinary"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        style={{ display: "none" }}
                        onChange={handleImageFile}
                        disabled={uploadingImg}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className={`${styles.modalFooter} ${styles.fullSpan}`}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => setProductModal(false)}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className={styles.btnPrimary}
                  disabled={savingProduct}
                >
                  {savingProduct ? "جاري الحفظ..." : "حفظ الصنف"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Add/Edit Modal */}
      {categoryModal && (
        <div
          className={styles.modalBackdrop}
          onClick={() => setCategoryModal(false)}
        >
          <div
            className={styles.modalCard}
            style={{ maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3>{categoryForm.id ? "تعديل القسم" : "إضافة قسم جديد"}</h3>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setCategoryModal(false)}
              >
                <CloseRoundedIcon sx={{ fontSize: 19 }} />
              </button>
            </div>

            <form
              onSubmit={handleSaveCategory}
              style={{ display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div className={styles.field}>
                <label>اسم القسم *</label>
                <input
                  type="text"
                  className={styles.input}
                  value={categoryForm.name}
                  onChange={(e) =>
                    setCategoryForm((c) => ({ ...c, name: e.target.value }))
                  }
                  required
                />
              </div>

              <div className={styles.field}>
                <label>وصف فرعي (اختياري)</label>
                <input
                  type="text"
                  className={styles.input}
                  value={categoryForm.subtitle}
                  onChange={(e) =>
                    setCategoryForm((c) => ({ ...c, subtitle: e.target.value }))
                  }
                  placeholder="مثال: شامي - فينو - سوري"
                />
              </div>

              <div className={styles.field}>
                <label>رقم الترتيب في المنيو</label>
                <input
                  type="number"
                  min="1"
                  className={styles.input}
                  value={categoryForm.order}
                  onChange={(e) =>
                    setCategoryForm((c) => ({ ...c, order: e.target.value }))
                  }
                />
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => setCategoryModal(false)}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className={styles.btnPrimary}
                  disabled={savingCategory}
                >
                  {savingCategory ? "جاري الحفظ..." : "حفظ القسم"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
