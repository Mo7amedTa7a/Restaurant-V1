import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { signToken } from "../middleware/auth.js";
import { getLoyaltyConfig } from "../config/loyalty.js";
import { getOrInitSettings } from "../services/settingsService.js";

const normalizePhone = (phone = "") => String(phone).replace(/\s+/g, "").trim();

export async function register(req, res, next) {
  try {
    const name = String(req.body.userName || req.body.name || "").trim();
    const phone = normalizePhone(req.body.userPhoneNumber || req.body.phone);
    const password = String(req.body.userPass || req.body.password || "");

    if (name.length < 2) {
      return res.status(400).json({ message: "من فضلك اكتب اسمك بالكامل." });
    }
    if (!/^\d{10,15}$/.test(phone)) {
      return res
        .status(400)
        .json({ message: "من فضلك اكتب رقم تليفون صحيح (أرقام فقط)." });
    }
    if (password.length < 4) {
      return res
        .status(400)
        .json({ message: "كلمة السر لازم تكون 4 حروف أو أرقام على الأقل." });
    }

    const exists = await User.findOne({ phone });
    if (exists) {
      return res
        .status(409)
        .json({ message: "رقم التليفون ده مسجّل قبل كده. سجّل دخولك." });
    }

    const settings = await getOrInitSettings();
    const loyaltyCfg = getLoyaltyConfig(settings.loyalty);
    const welcomePoints =
      loyaltyCfg.enabled && loyaltyCfg.WELCOME_BONUS_POINTS > 0
        ? loyaltyCfg.WELCOME_BONUS_POINTS
        : 0;

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      phone,
      passwordHash,
      points: welcomePoints,
      address: "",
      pointsHistory:
        welcomePoints > 0
          ? [
              {
                delta: welcomePoints,
                balanceAfter: welcomePoints,
                reason: "نقاط ترحيبية عند إنشاء الحساب",
                byAdmin: false,
              },
            ]
          : [],
    });

    const token = signToken(user);

    return res.status(201).json({
      token,
      user: user.toPublic(),
      loyalty: loyaltyCfg,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const phone = normalizePhone(req.body.userPhoneNumber || req.body.phone);
    const password = String(req.body.userPass || req.body.password || "");

    if (!phone || !password) {
      return res
        .status(400)
        .json({ message: "من فضلك اكتب رقم التليفون وكلمة السر." });
    }

    const user = await User.findOne({ phone }).select("+passwordHash");
    if (!user) {
      return res
        .status(401)
        .json({ message: "رقم التليفون غير مسجّل، أنشئ حساب جديد الأول." });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: "كلمة السر غير صحيحة." });
    }

    const settings = await getOrInitSettings();
    const token = signToken(user);

    return res.json({
      token,
      user: user.toPublic(),
      loyalty: getLoyaltyConfig(settings.loyalty),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const settings = await getOrInitSettings();
    return res.json({
      user: req.user.toPublic(),
      loyalty: getLoyaltyConfig(settings.loyalty),
    });
  } catch (err) {
    next(err);
  }
}
