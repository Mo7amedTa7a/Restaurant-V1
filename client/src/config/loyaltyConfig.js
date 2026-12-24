// الإعدادات الافتراضية لنظام نقاط الولاء (FOMO Points)
// يتم تحديثها تلقائياً من لوحة التحكم (/admin) ومن MongoDB عند تحميل الموقع

export const LOYALTY_CONFIG = {
  enabled: true,
  EGP_PER_POINT: 10,
  FREE_ORDER_POINTS: 100,
  FREE_ORDER_MAX_EGP: 150,
  WELCOME_BONUS_POINTS: 0,
};

export function normalizeLoyaltyConfig(cfg) {
  if (!cfg || typeof cfg !== "object") return LOYALTY_CONFIG;
  return {
    enabled: cfg.enabled !== undefined ? Boolean(cfg.enabled) : true,
    EGP_PER_POINT: Math.max(
      1,
      Number(cfg.EGP_PER_POINT ?? cfg.egpPerPoint) || LOYALTY_CONFIG.EGP_PER_POINT,
    ),
    FREE_ORDER_POINTS: Math.max(
      1,
      Number(cfg.FREE_ORDER_POINTS ?? cfg.freeOrderPoints) ||
        LOYALTY_CONFIG.FREE_ORDER_POINTS,
    ),
    FREE_ORDER_MAX_EGP: Math.max(
      1,
      Number(cfg.FREE_ORDER_MAX_EGP ?? cfg.freeOrderMaxEgp) ||
        LOYALTY_CONFIG.FREE_ORDER_MAX_EGP,
    ),
    WELCOME_BONUS_POINTS: Math.max(
      0,
      Number(cfg.WELCOME_BONUS_POINTS ?? cfg.welcomeBonusPoints) || 0,
    ),
  };
}

export function calculateEarnedPoints(paidAmount, config = LOYALTY_CONFIG) {
  const cfg = normalizeLoyaltyConfig(config);
  if (!cfg.enabled) return 0;
  if (!paidAmount || paidAmount <= 0) return 0;
  return Math.max(1, Math.floor(paidAmount / cfg.EGP_PER_POINT));
}

export function canRedeemFreeOrder(points = 0, config = LOYALTY_CONFIG) {
  const cfg = normalizeLoyaltyConfig(config);
  if (!cfg.enabled) return false;
  return Number(points) >= cfg.FREE_ORDER_POINTS;
}

export function calculateOrderTotals({
  subtotal,
  deliveryFee = 0,
  isLoggedIn,
  userPoints = 0,
  useFreeOrder = false,
  config = LOYALTY_CONFIG,
}) {
  const cfg = normalizeLoyaltyConfig(config);
  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  const safeDeliveryFee = Math.max(0, Number(deliveryFee) || 0);

  const eligibleForFree =
    cfg.enabled && isLoggedIn && canRedeemFreeOrder(userPoints, cfg);
  const applyingFree = eligibleForFree && useFreeOrder && safeSubtotal > 0;

  const discount = applyingFree
    ? Math.min(safeSubtotal, cfg.FREE_ORDER_MAX_EGP)
    : 0;
  const foodPayable = Math.max(0, safeSubtotal - discount);
  const finalTotal = foodPayable + safeDeliveryFee;
  const pointsRedeemed = applyingFree ? cfg.FREE_ORDER_POINTS : 0;
  const pointsEarned =
    cfg.enabled && isLoggedIn ? calculateEarnedPoints(foodPayable, cfg) : 0;

  return {
    subtotal: safeSubtotal,
    deliveryFee: safeDeliveryFee,
    discount,
    finalTotal,
    pointsRedeemed,
    pointsEarned,
    eligibleForFree,
    applyingFree,
    isCompletelyFree: applyingFree && finalTotal === 0,
  };
}
