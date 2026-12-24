import mongoose from "mongoose";

const cached =
  globalThis.__fomoMongoose ||
  (globalThis.__fomoMongoose = { conn: null, promise: null });

export async function connectDB() {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB_NAME?.trim() || "fomo_restaurant";

  if (!uri) {
    throw new Error("متغير MONGODB_URI غير موجود في إعدادات البيئة (.env / Vercel)");
  }

  if (
    uri.includes("<db_password>") ||
    uri.includes("<password>") ||
    uri.includes("<username>")
  ) {
    throw new Error(
      "من فضلك استبدل <username> و <db_password> في MONGODB_URI ببيانات حساب MongoDB Atlas الحقيقية.",
    );
  }

  mongoose.set("strictQuery", true);

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        dbName,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
      })
      .then((m) => {
        console.log(
          `✅ MongoDB Atlas connected: ${m.connection.host}/${m.connection.name}`,
        );
        return m;
      })
      .catch((err) => {
        cached.promise = null;
        const msg = String(err?.message || "");
        if (msg.includes("bad auth") || msg.includes("Authentication failed")) {
          throw new Error(
            "فشل تسجيل الدخول إلى MongoDB Atlas: تأكد من صحة اسم المستخدم وكلمة المرور.",
          );
        }
        if (
          msg.includes("IP") ||
          msg.includes("whitelist") ||
          msg.includes("ECONNREFUSED") ||
          msg.includes("timed out")
        ) {
          throw new Error(
            "تعذّر الوصول إلى MongoDB Atlas: افتح Network Access في Atlas واسمح بـ 0.0.0.0/0 (مطلوب لـ Vercel).",
          );
        }
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
