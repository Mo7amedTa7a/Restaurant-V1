import express from "express";
import cors from "cors";
import helmet from "helmet";
import authRoutes from "./routes/authRoutes.js";
import menuRoutes from "./routes/menuRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { ensureAppInitialized } from "./config/bootstrap.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

const app = express();

// Required on Vercel / reverse proxies so express-rate-limit reads real client IP
app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

const normalizeOrigin = (url = "") => String(url).trim().replace(/\/+$/, "");

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

const allowVercelPreviews =
  String(process.env.ALLOW_VERCEL_PREVIEWS || "true").toLowerCase() !== "false";

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      const clean = normalizeOrigin(origin);
      if (allowedOrigins.includes(clean) || allowedOrigins.includes("*")) {
        return cb(null, true);
      }
      if (allowVercelPreviews && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(clean)) {
        return cb(null, true);
      }
      return cb(new Error(`CORS origin not allowed: ${clean}`));
    },
    credentials: true,
    optionsSuccessStatus: 204,
  }),
);

// Larger JSON body allowed only on /api/admin/upload (within Vercel 4.5MB limit)
app.use((req, res, next) => {
  if (req.path === "/api/admin/upload") return next();
  return express.json({ limit: "200kb" })(req, res, next);
});

app.get("/", (_req, res) => {
  res.json({
    status: "ok",
    service: "fomo-restaurant-server",
    message: "FOMO Restaurant API is running",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "fomo-restaurant-server" });
});

// Lazy cold-start DB connect + one-time seed for Vercel Serverless
async function ensureReadyMiddleware(_req, _res, next) {
  try {
    await ensureAppInitialized();
    next();
  } catch (err) {
    next(err);
  }
}

app.use("/api/auth", ensureReadyMiddleware, authRoutes);
app.use("/api/menu", ensureReadyMiddleware, menuRoutes);
app.use("/api/orders", ensureReadyMiddleware, orderRoutes);
app.use("/api/admin", ensureReadyMiddleware, adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
