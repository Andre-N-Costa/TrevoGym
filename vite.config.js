// vite.config.js: settings for Vite, the tool that runs and builds the app.
//   npm run dev   -> opens the app at http://localhost:5174 and reloads on save
//   npm run build -> puts the finished app in the dist/ folder

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()], // lets Vite understand .jsx files
  // 5174, because TrevoFinance-React uses 5173: both can run at the same time.
  // strictPort = give an error if it is taken, instead of using another one.
  server: { port: 5174, strictPort: true },
});
