import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";

connectDB()
  .then(async () => {
    console.log("🎉 الاتصال بـ MongoDB Atlas شغّال بنجاح 100%!");
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch((err) => {
    console.error("❌ فشل اختبار الاتصال:", err.message);
    process.exit(1);
  });
