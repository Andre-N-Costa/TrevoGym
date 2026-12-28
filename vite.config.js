// vite.config.js: settings for Vite, the tool that runs and builds the app.
//   npm run dev     -> opens the app at http://localhost:5174 and reloads on save
//   npm run build   -> puts the finished app in the dist/ folder
//   npm run preview -> opens the finished app, to test it without internet

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Used only by "npm run build" (https://vite-pwa-org.netlify.app). It makes:
//   manifest.webmanifest   the name and the icon of the installed app
//   sw.js                  the service worker: keeps a copy of the whole app in
//                          the phone, so it opens without internet
const installable_app = VitePWA({
  injectRegister: "script-defer",
  workbox: {
    globPatterns: ["**/*.{js,css,html,png,svg}"], // what it keeps
    // A new version is kept while you use the old one, and opens the next time
    skipWaiting: true,
    clientsClaim: true,
  },
  manifest: {
    name: "TrevoGym",
    short_name: "TrevoGym",
    lang: "pt-PT",
    display: "standalone", // full screen, without the browser bars
    background_color: "#1b7f3a",
    theme_color: "#1b7f3a", // the same as --accent in Styles.css
    icons: [
      { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
      // "maskable": Android may cut it in a circle. The drawing fits in the middle 80%.
      {
        src: "icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  },
});

export default defineConfig({
  plugins: [
    react(), // lets Vite understand .jsx files
    installable_app,
  ],
  // "./" = the files are next to index.html, so the app works in any address
  base: "./",
  // 5174, because TrevoFinance-React uses 5173: both can run at the same time.
  // strictPort = give an error if it is taken, instead of using another one.
  server: { port: 5174, strictPort: true },
});
