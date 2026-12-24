import bcrypt from "bcryptjs";
import User from "../models/User.js";

export async function ensureAdminUser() {
  const existingAdmin = await User.findOne({ role: "admin" });
  if (existingAdmin) {
    return { created: false, phone: existingAdmin.phone };
  }

  const adminPhone = String(process.env.ADMIN_PHONE || "01000000000")
    .replace(/\s+/g, "")
    .trim();
  const adminPassword = String(process.env.ADMIN_PASSWORD || "fomo2026");
  const adminName = String(process.env.ADMIN_NAME || "مدير FOMO").trim();

  const existingByPhone = await User.findOne({ phone: adminPhone });
  if (existingByPhone) {
    existingByPhone.role = "admin";
    await existingByPhone.save();
    console.log(`👑 Promoted existing user (${adminPhone}) to admin`);
    return { created: false, promoted: true, phone: adminPhone };
  }

  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await User.create({
    name: adminName,
    phone: adminPhone,
    passwordHash,
    points: 0,
    address: "أسيوط الجديدة – داخل TWINS CLUB",
    role: "admin",
  });

  console.log(`👑 Seeded default FOMO Admin account (phone: ${adminPhone})`);
  return { created: true, phone: adminPhone };
}
