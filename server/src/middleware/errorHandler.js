export function notFoundHandler(_req, res) {
  res.status(404).json({ message: "المسار المطلوب غير موجود." });
}

export function errorHandler(err, _req, res, _next) {
  console.error("❌ Server error:", err);
  const status = err.statusCode || 500;
  res.status(status).json({
    message:
      status === 500
        ? "حصل خطأ في السيرفر، جرّب تاني بعد شوية."
        : err.message || "حصل خطأ غير متوقع.",
  });
}
