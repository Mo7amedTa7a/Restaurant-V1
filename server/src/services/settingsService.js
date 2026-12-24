import Settings from "../models/Settings.js";
import { loadMenuSeedJson } from "../seed/seedMenu.js";
import { getLoyaltyConfig } from "../config/loyalty.js";

function buildDefaultSettingsPayload() {
  const seed = loadMenuSeedJson();
  const envLoyalty = getLoyaltyConfig();
  const envChatId = process.env.TELEGRAM_CHAT_ID?.trim();
  const recipients = [];

  if (envChatId && !envChatId.includes("YOUR_")) {
    recipients.push({
      name: "الإدارة الرئيسية",
      chatId: envChatId,
      roleLabel: "الإدارة",
      active: true,
    });
  }

  return {
    key: "main",
    site: {
      restaurantName: seed.restaurant?.name || "FOMO",
      tagline: seed.restaurant?.tagline || "أكل بطعم مختلف",
      heroDescription:
        "سندوتشات شامي وفينو وسوري، فطائر حادقة وحلوة، وفرايز بوكس بإضافات وصوصات طازة تتعملك أول بأول.",
      heroImage: "/Products/hero-feast.jpg",
      heroImagePublicId: "",
      locationBadge: "أسيوط الجديدة • داخل TWINS CLUB",
      address:
        seed.branches?.[0]?.address ||
        "أسيوط الجديدة – خلف هايبر مول – داخل TWINS CLUB",
      contactEmail: "mohamedtaha1625@gmail.com",
      phoneNumbers:
        Array.isArray(seed.phoneNumbers) && seed.phoneNumbers.length > 0
          ? seed.phoneNumbers
          : ["01123660182", "01030442397"],
      workingHours: "يومياً من 12 ظهراً حتى 2 صباحاً",
      deliveryFee: 0,
      isOrderingOpen: true,
      closedMessage: "المطعم مغلق حالياً لاستقبال الطلبات، نرحب بكم قريباً!",
      social: { facebook: "", instagram: "", tiktok: "" },
    },
    loyalty: {
      enabled: true,
      egpPerPoint: envLoyalty.EGP_PER_POINT,
      freeOrderPoints: envLoyalty.FREE_ORDER_POINTS,
      freeOrderMaxEgp: envLoyalty.FREE_ORDER_MAX_EGP,
      welcomeBonusPoints: envLoyalty.WELCOME_BONUS_POINTS,
    },
    telegram: {
      botTokenOverride: "",
      recipients,
    },
  };
}

export async function getOrInitSettings({ includeSecret = false } = {}) {
  const query = Settings.findOne({ key: "main" });
  if (includeSecret) {
    query.select("+telegram.botTokenOverride");
  }
  let doc = await query;

  if (!doc) {
    try {
      doc = await Settings.create(buildDefaultSettingsPayload());
    } catch (err) {
      if (err.code === 11000) {
        const retry = Settings.findOne({ key: "main" });
        if (includeSecret) retry.select("+telegram.botTokenOverride");
        doc = await retry;
      } else {
        throw err;
      }
    }
  }

  return doc;
}

export function formatPublicSettings(doc) {
  const loyalty = getLoyaltyConfig(doc?.loyalty);
  return {
    site: {
      restaurantName: doc?.site?.restaurantName || "FOMO",
      tagline: doc?.site?.tagline || "أكل بطعم مختلف",
      heroDescription: doc?.site?.heroDescription || "",
      heroImage: doc?.site?.heroImage || "/Products/hero-feast.jpg",
      heroImagePublicId: doc?.site?.heroImagePublicId || "",
      locationBadge: doc?.site?.locationBadge || "",
      address: doc?.site?.address || "",
      contactEmail: doc?.site?.contactEmail || "mohamedtaha1625@gmail.com",
      phoneNumbers: Array.isArray(doc?.site?.phoneNumbers)
        ? doc.site.phoneNumbers
        : [],
      workingHours: doc?.site?.workingHours || "",
      deliveryFee: Number(doc?.site?.deliveryFee) || 0,
      isOrderingOpen: doc?.site?.isOrderingOpen !== false,
      closedMessage: doc?.site?.closedMessage || "",
      social: {
        facebook: doc?.site?.social?.facebook || "",
        instagram: doc?.site?.social?.instagram || "",
        tiktok: doc?.site?.social?.tiktok || "",
      },
    },
    loyalty,
  };
}

export async function getEffectiveTelegramConfig() {
  const doc = await getOrInitSettings({ includeSecret: true });
  const overrideToken = doc?.telegram?.botTokenOverride?.trim() || "";
  const envToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || "";
  const rawToken = overrideToken || envToken;
  const token = rawToken && !rawToken.includes("YOUR_") ? rawToken : "";

  const dbRecipients = Array.isArray(doc?.telegram?.recipients)
    ? doc.telegram.recipients
    : [];

  let activeRecipients = dbRecipients
    .filter((r) => r.active && r.chatId)
    .map((r) => ({
      id: r._id?.toString(),
      name: r.name,
      chatId: String(r.chatId).trim(),
      roleLabel: r.roleLabel || "فريق العمل",
    }));

  if (dbRecipients.length === 0) {
    const envChatId = process.env.TELEGRAM_CHAT_ID?.trim();
    if (envChatId && !envChatId.includes("YOUR_")) {
      activeRecipients = [
        {
          id: "env-default",
          name: "الإدارة الرئيسية",
          chatId: envChatId,
          roleLabel: "الإدارة",
        },
      ];
    }
  }

  return {
    token,
    usingOverrideToken: Boolean(overrideToken),
    recipients: dbRecipients,
    activeRecipients,
  };
}
