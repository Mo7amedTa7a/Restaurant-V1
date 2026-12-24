import { createSlice } from "@reduxjs/toolkit";
import { fetchProducts } from "../../apis/FetchProducts";
import {
  LOYALTY_CONFIG,
  normalizeLoyaltyConfig,
} from "../../config/loyaltyConfig";

export const DEFAULT_SITE_SETTINGS = {
  restaurantName: "FOMO",
  tagline: "أكل بطعم مختلف",
  heroDescription:
    "سندوتشات شامي وفينو وسوري، فطائر حادقة وحلوة، وفرايز بوكس بإضافات وصوصات طازة تتعملك أول بأول.",
  heroImage: "/Products/hero-feast.jpg",
  heroImagePublicId: "",
  locationBadge: "أسيوط الجديدة • داخل TWINS CLUB",
  address: "أسيوط الجديدة – خلف هايبر مول – داخل TWINS CLUB",
  contactEmail: "mohamedtaha1625@gmail.com",
  phoneNumbers: ["01123660182", "01030442397"],
  workingHours: "يومياً من 12 ظهراً حتى 2 صباحاً",
  deliveryFee: 0,
  isOrderingOpen: true,
  closedMessage: "المطعم مغلق حالياً لاستقبال الطلبات، نرحب بكم قريباً!",
  social: { facebook: "", instagram: "", tiktok: "" },
};

const initialState = {
  items: [],
  categories: [],
  site: DEFAULT_SITE_SETTINGS,
  loyalty: LOYALTY_CONFIG,
  status: "idle",
  error: null,
};

const ProductsSlice = createSlice({
  name: "products",
  initialState,
  reducers: {
    updateLiveSettings: (state, action) => {
      if (action.payload?.site) {
        state.site = { ...DEFAULT_SITE_SETTINGS, ...action.payload.site };
      }
      if (action.payload?.loyalty) {
        state.loyalty = normalizeLoyaltyConfig(action.payload.loyalty);
      }
    },
    invalidateMenu: (state) => {
      state.status = "idle";
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchProducts.pending, (state) => {
      state.status = "loading";
      state.error = null;
    });
    builder.addCase(fetchProducts.fulfilled, (state, action) => {
      state.status = "succeeded";
      state.items = action.payload.products || [];
      state.categories = action.payload.categories || [];
      if (action.payload.site) {
        state.site = { ...DEFAULT_SITE_SETTINGS, ...action.payload.site };
      }
      if (action.payload.loyalty) {
        state.loyalty = normalizeLoyaltyConfig(action.payload.loyalty);
      }
    });
    builder.addCase(fetchProducts.rejected, (state, action) => {
      state.status = "failed";
      if (action.meta.aborted) {
        state.status = "idle";
        return;
      }
      state.error = action.payload || action.error.message;
    });
  },
});

export const { updateLiveSettings, invalidateMenu } = ProductsSlice.actions;

export default ProductsSlice.reducer;
