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
    // What it keeps. index-*.map: the source map, so the logs also work without internet
    globPatterns: ["**/*.{js,css,html,png,svg}", "assets/index-*.map"],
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
    theme_color: "#1b7f3a", // the same as --bar in Styles.css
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
  // For the logs (src/logs/CodePlace.js), which show the file and the line of your code also
  // in the published app:
  //   sourcemap       makes the file that says where each part of the code came from
  //   minify          makes the code smaller, but keeps the names of the functions, and
  //                   does not join them (compress), or the lines would be wrong
  //   codeSplitting   the libraries in another file, so the source map of yours is small
  build: {
    sourcemap: true,
    rolldownOptions: {
      output: {
        sourcemapExcludeSources: true,
        minify: { compress: false, mangle: { keepNames: true }, codegen: true },
        codeSplitting: { groups: [{ name: "libraries", test: /node_modules/ }] },
      },
    },
  },
  // 5174, because TrevoFinance-React uses 5173: both can run at the same time.
  // strictPort = give an error if it is taken, instead of using another one.
  server: {
    port: 5174,
    strictPort: true,
    // What the app writes in the console of the browser is also in the terminal of
    // VS Code: the logs ("log", from src/logs/Log.js), the warnings and the errors
    forwardConsole: { logLevels: ["log", "warn", "error"] },
  },
});
