import mongoose from "mongoose";

const telegramRecipientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    chatId: { type: String, required: true, trim: true, maxlength: 60 },
    roleLabel: { type: String, default: "فريق العمل", trim: true, maxlength: 40 },
    active: { type: Boolean, default: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "main" },
    site: {
      restaurantName: { type: String, default: "FOMO", trim: true },
      tagline: { type: String, default: "أكل بطعم مختلف", trim: true },
      heroDescription: {
        type: String,
        default:
          "سندوتشات شامي وفينو وسوري، فطائر حادقة وحلوة، وفرايز بوكس بإضافات وصوصات طازة تتعملك أول بأول.",
        trim: true,
      },
      heroImage: {
        type: String,
        default: "/Products/hero-feast.jpg",
        trim: true,
      },
      heroImagePublicId: { type: String, default: "", trim: true },
      locationBadge: {
        type: String,
        default: "أسيوط الجديدة • داخل TWINS CLUB",
        trim: true,
      },
      address: {
        type: String,
        default: "أسيوط الجديدة – خلف هايبر مول – داخل TWINS CLUB",
        trim: true,
      },
      contactEmail: {
        type: String,
        default: "mohamedtaha1625@gmail.com",
        trim: true,
      },
      phoneNumbers: {
        type: [String],
        default: ["01123660182", "01030442397"],
      },
      workingHours: {
        type: String,
        default: "يومياً من 12 ظهراً حتى 2 صباحاً",
        trim: true,
      },
      deliveryFee: { type: Number, default: 0, min: 0 },
      isOrderingOpen: { type: Boolean, default: true },
      closedMessage: {
        type: String,
        default: "المطعم مغلق حالياً لاستقبال الطلبات، نرحب بكم قريباً!",
        trim: true,
      },
      social: {
        facebook: { type: String, default: "", trim: true },
        instagram: { type: String, default: "", trim: true },
        tiktok: { type: String, default: "", trim: true },
      },
    },
    loyalty: {
      enabled: { type: Boolean, default: true },
      egpPerPoint: { type: Number, default: 10, min: 1 },
      freeOrderPoints: { type: Number, default: 100, min: 1 },
      freeOrderMaxEgp: { type: Number, default: 150, min: 1 },
      welcomeBonusPoints: { type: Number, default: 0, min: 0 },
    },
    telegram: {
      botTokenOverride: { type: String, default: "", select: false },
      recipients: { type: [telegramRecipientSchema], default: [] },
    },
  },
  { timestamps: true },
);

export default mongoose.model("Settings", settingsSchema);
