import { connectDB } from "./db.js";
import { seedMenu } from "../seed/seedMenu.js";
import { ensureAdminUser } from "../seed/seedAdmin.js";
import { getOrInitSettings } from "../services/settingsService.js";

const state =
  globalThis.__fomoBootstrap ||
  (globalThis.__fomoBootstrap = { ready: false, promise: null });

export async function ensureAppInitialized() {
  if (state.ready) {
    // Re-verify DB connection in case idle serverless socket closed
    await connectDB();
    return;
  }

  if (!state.promise) {
    state.promise = (async () => {
      await connectDB();
      await seedMenu({ force: false });
      await ensureAdminUser();
      await getOrInitSettings();
      state.ready = true;
    })().catch((err) => {
      state.promise = null;
      state.ready = false;
      throw err;
    });
  }

  await state.promise;
}
