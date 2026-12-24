import express, { Router } from "express";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import {
  addTelegramRecipient,
  adjustCustomerPoints,
  createCategory,
  createProduct,
  deleteCategory,
  deleteCustomer,
  deleteOrder,
  deleteProduct,
  deleteTelegramRecipient,
  discoverTelegramRecipients,
  getAdminMenu,
  getAdminOrders,
  getAdminSettings,
  getCustomerDetails,
  getCustomers,
  getDashboardStats,
  getTelegramDashboard,
  resendOrderTelegram,
  testTelegram,
  toggleProductAvailability,
  updateCategory,
  updateCustomerRole,
  updateLoyaltySettings,
  updateOrderStatus,
  updateProduct,
  updateSiteSettings,
  updateTelegramRecipient,
  updateTelegramToken,
  uploadProductImage,
} from "../controllers/adminController.js";

const router = Router();

router.use(requireAuth, requireAdmin);

// Overview & Accounting
router.get("/stats", getDashboardStats);

// Orders
router.get("/orders", getAdminOrders);
router.patch("/orders/:orderId/status", updateOrderStatus);
router.post("/orders/:orderId/resend-telegram", resendOrderTelegram);
router.delete("/orders/:orderId", deleteOrder);

// Customers & Points
router.get("/customers", getCustomers);
router.get("/customers/:id", getCustomerDetails);
router.patch("/customers/:id/points", adjustCustomerPoints);
router.patch("/customers/:id/role", updateCustomerRole);
router.delete("/customers/:id", deleteCustomer);

// Menu & Categories
router.get("/menu", getAdminMenu);
router.post("/categories", createCategory);
router.put("/categories/:id", updateCategory);
router.delete("/categories/:id", deleteCategory);

router.post("/products", createProduct);
router.put("/products/:id", updateProduct);
router.patch("/products/:id/toggle", toggleProductAvailability);
router.delete("/products/:id", deleteProduct);
router.post("/upload", express.json({ limit: "6mb" }), uploadProductImage);

// Site & Loyalty Settings
router.get("/settings", getAdminSettings);
router.put("/settings/site", updateSiteSettings);
router.put("/settings/loyalty", updateLoyaltySettings);

// Telegram Multi-Recipient Bot Manager
router.get("/telegram", getTelegramDashboard);
router.get("/telegram/discover", discoverTelegramRecipients);
router.post("/telegram/recipients", addTelegramRecipient);
router.patch("/telegram/recipients/:recipientId", updateTelegramRecipient);
router.delete("/telegram/recipients/:recipientId", deleteTelegramRecipient);
router.post("/telegram/test", testTelegram);
router.put("/telegram/token", updateTelegramToken);

export default router;
