import Category from "../models/Category.js";
import Product from "../models/Product.js";
import {
  formatPublicSettings,
  getOrInitSettings,
} from "../services/settingsService.js";

export async function getMenu(_req, res, next) {
  try {
    const [categories, products, settingsDoc] = await Promise.all([
      Category.find({}, { _id: 0, __v: 0 }).sort({ order: 1, id: 1 }).lean(),
      Product.find({}, { _id: 0, __v: 0 }).sort({ id: 1 }).lean(),
      getOrInitSettings(),
    ]);

    const { site, loyalty } = formatPublicSettings(settingsDoc);

    return res.json({
      restaurant: {
        name: site.restaurantName,
        tagline: site.tagline,
        currency: "جنيه",
      },
      branches: [{ name: site.locationBadge, address: site.address }],
      phoneNumbers: site.phoneNumbers,
      site,
      loyalty,
      categories,
      products,
    });
  } catch (err) {
    next(err);
  }
}
