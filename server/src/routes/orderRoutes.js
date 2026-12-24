import { Router } from "express";
import rateLimit from "express-rate-limit";
import { createOrder, getMyOrders } from "../controllers/orderController.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";

const router = Router();

const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  message: { message: "تم إرسال طلبات كثيرة مؤقتاً، حاول بعد دقائق." },
});

// Guest OR Logged-in user can place an order
router.post("/", orderLimiter, optionalAuth, createOrder);

// Logged-in user order history
router.get("/my", requireAuth, getMyOrders);

export default router;
