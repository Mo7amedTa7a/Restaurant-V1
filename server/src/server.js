import "dotenv/config";
import app from "./app.js";
import { ensureAppInitialized } from "./config/bootstrap.js";

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  await ensureAppInitialized();

  app.listen(PORT, () => {
    console.log(`🚀 FOMO Server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("❌ Failed to start FOMO Server:", err.message);
  process.exit(1);
});
