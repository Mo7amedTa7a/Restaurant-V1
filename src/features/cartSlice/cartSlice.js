import { createSlice } from "@reduxjs/toolkit";

// كل عنصر في السلة له cartKey فريد (رقم المنتج + الخيار: ساده / موتزاريلا).
// أي عناصر قديمة محفوظة في المتصفح من المنيو القديم (بدون cartKey) بتتشال.
const loadCart = () => {
  try {
    const saved = JSON.parse(localStorage.getItem("ProductsInCart")) || [];
    return saved.filter((item) => item.cartKey);
  } catch {
    return [];
  }
};

const save = (items) =>
  localStorage.setItem("ProductsInCart", JSON.stringify(items));

const initialState = {
  items: loadCart(),
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart: (state, action) => {
      const exist = state.items.find(
        (item) => item.cartKey === action.payload.cartKey,
      );
      if (!exist) {
        state.items.push({ quantity: 1, ...action.payload });
        save(state.items);
      }
    },

    // payload: cartKey
    removeCart: (state, action) => {
      state.items = state.items.filter((item) => item.cartKey !== action.payload);
      save(state.items);
    },

    incItem: (state, action) => {
      const product = state.items.find((item) => item.cartKey === action.payload);
      if (product) {
        product.quantity++;
      }
      save(state.items);
    },

    decItem: (state, action) => {
      const product = state.items.find((item) => item.cartKey === action.payload);
      if (!product) return;
      if (product.quantity > 1) {
        product.quantity--;
      } else {
        state.items = state.items.filter(
          (item) => item.cartKey !== action.payload,
        );
      }
      save(state.items);
    },

    clearCart: (state) => {
      state.items = [];
      save(state.items);
    },
  },
});

export const { addToCart, removeCart, incItem, decItem, clearCart } =
  cartSlice.actions;
export default cartSlice.reducer;
