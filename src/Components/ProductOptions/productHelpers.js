// أدوات مشتركة للمنتجات اللي ليها أكتر من سعر (ساده / موتزاريلا)

export const currency = "جنيه";

export const getPrice = (product, optionIndex = 0) =>
  product.options?.[optionIndex]?.price ?? product.price;

// بيجهز عنصر السلة من المنتج والخيار المختار
export const buildCartItem = (product, optionIndex = 0) => {
  const option = product.options?.[optionIndex];
  return {
    ...product,
    productId: product.id,
    cartKey: option ? `${product.id}-${optionIndex}` : `${product.id}`,
    optionLabel: option?.label ?? null,
    price: getPrice(product, optionIndex),
    quantity: 1,
  };
};

export const getCartKey = (product, optionIndex = 0) =>
  product.options ? `${product.id}-${optionIndex}` : `${product.id}`;

export const getCartName = (item) =>
  item.optionLabel ? `${item.name} (${item.optionLabel})` : item.name;
