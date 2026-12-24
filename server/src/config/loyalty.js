export function getLoyaltyConfig(override = null) {
  if (override && typeof override === "object") {
    return {
      enabled: override.enabled !== undefined ? Boolean(override.enabled) : true,
      EGP_PER_POINT:
        Math.max(1, Number(override.egpPerPoint ?? override.EGP_PER_POINT) || 10),
      FREE_ORDER_POINTS:
        Math.max(1, Number(override.freeOrderPoints ?? override.FREE_ORDER_POINTS) || 100),
      FREE_ORDER_MAX_EGP:
        Math.max(1, Number(override.freeOrderMaxEgp ?? override.FREE_ORDER_MAX_EGP) || 150),
      WELCOME_BONUS_POINTS:
        Math.max(0, Number(override.welcomeBonusPoints ?? override.WELCOME_BONUS_POINTS) || 0),
    };
  }

  return {
    enabled: true,
    EGP_PER_POINT: Math.max(1, Number(process.env.EGP_PER_POINT) || 10),
    FREE_ORDER_POINTS: Math.max(1, Number(process.env.FREE_ORDER_POINTS) || 100),
    FREE_ORDER_MAX_EGP: Math.max(1, Number(process.env.FREE_ORDER_MAX_EGP) || 150),
    WELCOME_BONUS_POINTS: Math.max(0, Number(process.env.WELCOME_BONUS_POINTS) || 0),
  };
}

export function calculateEarnedPoints(paidAmount, cfg = getLoyaltyConfig()) {
  if (cfg.enabled === false) return 0;
  if (!paidAmount || paidAmount <= 0) return 0;
  return Math.max(1, Math.floor(paidAmount / cfg.EGP_PER_POINT));
}

export function calculateOrderTotals({
  subtotal,
  deliveryFee = 0,
  isLoggedIn,
  userPoints = 0,
  useFreeOrder = false,
  loyaltyConfig = null,
}) {
  const cfg = getLoyaltyConfig(loyaltyConfig);
  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  const safeDeliveryFee = Math.max(0, Number(deliveryFee) || 0);

  const loyaltyEnabled = cfg.enabled !== false;
  const eligibleForFree =
    loyaltyEnabled &&
    Boolean(isLoggedIn) &&
    Number(userPoints) >= cfg.FREE_ORDER_POINTS;
  const applyingFree = eligibleForFree && Boolean(useFreeOrder) && safeSubtotal > 0;

  const discount = applyingFree
    ? Math.min(safeSubtotal, cfg.FREE_ORDER_MAX_EGP)
    : 0;
  const foodPayable = Math.max(0, safeSubtotal - discount);
  const finalTotal = foodPayable + safeDeliveryFee;
  const pointsRedeemed = applyingFree ? cfg.FREE_ORDER_POINTS : 0;
  const pointsEarned =
    loyaltyEnabled && isLoggedIn ? calculateEarnedPoints(foodPayable, cfg) : 0;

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
