import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "dotenv/config";
import { connectDB } from "../config/db.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_PATH = path.join(__dirname, "menuData.json");

export function loadMenuSeedJson() {
  return JSON.parse(fs.readFileSync(SEED_PATH, "utf8"));
}

export async function seedMenu({ force = false } = {}) {
  const data = loadMenuSeedJson();

  if (!force) {
    const [catCount, prodCount] = await Promise.all([
      Category.countDocuments(),
      Product.countDocuments(),
    ]);
    if (catCount > 0 && prodCount > 0) {
      return { seeded: false, categories: catCount, products: prodCount };
    }
  }

  await Category.bulkWrite(
    data.categories.map((cat, idx) => ({
      updateOne: {
        filter: { id: cat.id },
        update: { $set: { ...cat, order: idx + 1 } },
        upsert: true,
      },
    })),
  );

  await Product.bulkWrite(
    data.products.map((prod) => ({
      updateOne: {
        filter: { id: prod.id },
        update: { $set: prod },
        upsert: true,
      },
    })),
  );

  console.log(
    `🌱 Seeded FOMO menu: ${data.categories.length} categories, ${data.products.length} products`,
  );
  return {
    seeded: true,
    categories: data.categories.length,
    products: data.products.length,
  };
}

// Allow running directly: `npm run seed`
const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  connectDB()
    .then(() => seedMenu({ force: true }))
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("❌ Seed failed:", err);
      process.exit(1);
    });
}
