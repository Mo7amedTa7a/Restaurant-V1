/**
 * Compresses & resizes an image File in the browser before uploading to
 * /api/admin/upload so even large mobile camera photos stay well below
 * Vercel's 4.5 MB Serverless Function payload limit and upload rapidly.
 */
export async function compressImageToDataUrl(
  file,
  { maxWidth = 1200, quality = 0.84 } = {},
) {
  if (!file || !/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
    throw new Error("صيغة الصورة غير مدعومة. اختر JPG أو PNG أو WebP.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("تعذّر قراءة ملف الصورة."));
      el.src = objectUrl;
    });

    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("تعذّر معالجة الصورة في المتصفح.");
    }

    ctx.drawImage(img, 0, 0, width, height);

    // Keep PNG transparency only if small PNG, otherwise JPEG for compact payload
    const mime =
      file.type === "image/png" && file.size < 600 * 1024
        ? "image/png"
        : "image/jpeg";

    return canvas.toDataURL(mime, quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
