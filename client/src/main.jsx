import { createRoot } from "react-dom/client";
import App from "./App.jsx";
// نسخة Bootstrap الخاصة بالعربي (RTL)
import "bootstrap/dist/css/bootstrap.rtl.min.css";
import "./styles/global.css";

import createCache from "@emotion/cache";
import { CacheProvider } from "@emotion/react";
import { prefixer } from "stylis";
import rtlPlugin from "stylis-plugin-rtl";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import theme from "./Theme/Theme.jsx";

// بيقلب ستايلات MUI لليمين/اليسار تلقائي
const cacheRtl = createCache({
  key: "muirtl",
  stylisPlugins: [prefixer, rtlPlugin],
});

createRoot(document.getElementById("root")).render(
  <CacheProvider value={cacheRtl}>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </CacheProvider>
);
