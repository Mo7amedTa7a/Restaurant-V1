import { v2 as cloudinary } from "cloudinary";

const PLACEHOLDER_TOKENS = ["your_", "YOUR_", "<", "change_this"];

function isRealValue(val = "") {
  const s = String(val).trim();
  if (!s) return false;
  return !PLACEHOLDER_TOKENS.some((p) => s.includes(p));
}

export function isCloudinaryConfigured() {
  return (
    isRealValue(process.env.CLOUDINARY_CLOUD_NAME) &&
    isRealValue(process.env.CLOUDINARY_API_KEY) &&
    isRealValue(process.env.CLOUDINARY_API_SECRET)
  );
}

function configureCloudinary() {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      "إعدادات Cloudinary غير مكتملة. أضف CLOUDINARY_CLOUD_NAME و CLOUDINARY_API_KEY و CLOUDINARY_API_SECRET في server/.env.",
    );
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });
}

function getBaseFolder() {
  return (process.env.CLOUDINARY_FOLDER || "fomo-restaurant").trim();
}

export async function uploadImageDataUrl(
  dataUrl,
  { subfolder = "menu", publicId = undefined } = {},
) {
  configureCloudinary();

  const raw = String(dataUrl || "");
  const match = raw.match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i);
  if (!match) {
    throw new Error("صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WebP فقط.");
  }

  const sizeBytes = Buffer.byteLength(match[2], "base64");
  if (sizeBytes > 4 * 1024 * 1024) {
    throw new Error("حجم الصورة كبير جداً (الحد الأقصى 4 ميجابايت).");
  }

  const folder = `${getBaseFolder()}/${subfolder}`;
  const options = {
    folder,
    resource_type: "image",
    overwrite: Boolean(publicId),
    transformation: [{ width: 1200, crop: "limit", quality: "auto", fetch_format: "auto" }],
  };
  if (publicId) options.public_id = publicId;

  const result = await cloudinary.uploader.upload(raw, options);
  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
}

export async function uploadLocalImageFile(
  filePath,
  { subfolder = "menu", publicId = undefined, maxWidth = 1000 } = {},
) {
  configureCloudinary();

  const folder = `${getBaseFolder()}/${subfolder}`;
  const options = {
    folder,
    resource_type: "image",
    overwrite: true,
    transformation: [
      { width: maxWidth, crop: "limit", quality: "auto", fetch_format: "auto" },
    ],
  };
  if (publicId) options.public_id = publicId;

  const result = await cloudinary.uploader.upload(filePath, options);
  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
}

export async function deleteCloudinaryImage(publicId) {
  if (!publicId || !isCloudinaryConfigured()) return false;
  try {
    configureCloudinary();
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
    return true;
  } catch {
    return false;
  }
}
