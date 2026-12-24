import { Router } from "express";
import rateLimit from "express-rate-limit";
import { getMe, login, register } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: "محاولات كتير في وقت قصير، استنى شوية وجرّب تاني." },
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.get("/me", requireAuth, getMe);

export default router;
