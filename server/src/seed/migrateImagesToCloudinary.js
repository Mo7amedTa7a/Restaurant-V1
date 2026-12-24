import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { seedMenu } from "./seedMenu.js";
import { getOrInitSettings } from "../services/settingsService.js";
import Product from "../models/Product.js";
import {
  isCloudinaryConfigured,
  uploadLocalImageFile,
} from "../services/cloudinaryService.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_PUBLIC_DIR = path.resolve(__dirname, "../../../client/public");

function resolveLocalAssetPath(imagePath = "") {
  const rel = String(imagePath).replace(/^\/+/, "");
  if (!rel) return null;
  const full = path.join(CLIENT_PUBLIC_DIR, rel);
  return fs.existsSync(full) ? full : null;
}

async function run() {
  if (!isCloudinaryConfigured()) {
    console.error(
      "❌ إعدادات Cloudinary غير مضافة بعد في server/.env!\n" +
        "أضف CLOUDINARY_CLOUD_NAME و CLOUDINARY_API_KEY و CLOUDINARY_API_SECRET ثم أعد تشغيل الأمر.",
    );
    process.exit(1);
  }

  const force = process.argv.includes("--force");
  await connectDB();
  await seedMenu({ force: false });
  const settings = await getOrInitSettings();

  // 1. Migrate Hero Image
  const heroIsCloud = String(settings.site?.heroImage || "").includes(
    "res.cloudinary.com",
  );
  if (!heroIsCloud || force) {
    const heroFile = resolveLocalAssetPath("/Products/hero-feast.jpg");
    if (heroFile) {
      console.log("⬆️  Uploading hero image to Cloudinary...");
      const uploaded = await uploadLocalImageFile(heroFile, {
        subfolder: "hero",
        publicId: "hero-feast",
        maxWidth: 1600,
      });
      settings.site.heroImage = uploaded.url;
      settings.site.heroImagePublicId = uploaded.publicId;
      await settings.save();
      console.log(`✅ Hero image migrated -> ${uploaded.url}`);
    } else {
      console.warn("⚠️ Local hero-feast.jpg not found in client/public/Products/");
    }
  } else {
    console.log("⏭️  Hero image already on Cloudinary");
  }

  // 2. Migrate all Product images in MongoDB
  const products = await Product.find({}).sort({ id: 1 });
  const targets = products.filter(
    (p) => force || !String(p.image || "").includes("res.cloudinary.com"),
  );

  console.log(
    `📦 Found ${products.length} products in MongoDB (${targets.length} to upload to Cloudinary)...`,
  );

  let uploadedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  const BATCH_SIZE = 5;
  for (let i = 0; i < targets.length; i += BATCH_SIZE) {
    const batch = targets.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (prod) => {
        const localFile =
          resolveLocalAssetPath(prod.image) ||
          resolveLocalAssetPath(`/Products/menu/${prod.id}.jpg`);

        if (!localFile) {
          console.warn(`⚠️ Missing local file for #${prod.id} (${prod.name})`);
          skippedCount += 1;
          return;
        }

        try {
          const uploaded = await uploadLocalImageFile(localFile, {
            subfolder: "menu",
            publicId: `product-${prod.id}`,
            maxWidth: 900,
          });
          prod.image = uploaded.url;
          prod.imagePublicId = uploaded.publicId;
          await prod.save();
          uploadedCount += 1;
          console.log(
            `✅ [${uploadedCount}/${targets.length}] #${prod.id} ${prod.name}`,
          );
        } catch (err) {
          failedCount += 1;
          console.error(`❌ Failed #${prod.id} (${prod.name}):`, err.message);
        }
      }),
    );
  }

  console.log(
    `\n🎉 Migration complete! Uploaded: ${uploadedCount} | Skipped: ${skippedCount} | Failed: ${failedCount}`,
  );
  if (failedCount === 0) {
    console.log(
      "💡 كل الصور أصبحت الآن على Cloudinary وروابطها محفوظة في MongoDB Atlas — تقدر تحذف مجلد client/public/Products لو حابب.",
    );
  }

  await mongoose.disconnect();
  process.exit(failedCount > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error("❌ Migration error:", err.message);
  process.exit(1);
});
