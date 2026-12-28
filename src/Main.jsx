// Main.jsx: the first file that runs. It tells React to draw <App />
// inside <div id="root"> of index.html.

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { useAppData } from "./AppData.js";
import { getText } from "./TextProperties.js";
import "./Styles.css";

// <html lang="...">: tells the phone which language the page is in
function setPageLanguage() {
  document.documentElement.lang = getText("common.locale");
}
setPageLanguage();
useAppData.subscribe(setPageLanguage); // and again when you change it

const root_element = document.getElementById("root");

createRoot(root_element).render(
  // StrictMode only adds extra checks while developing (npm run dev)
  <StrictMode>
    <App />
  </StrictMode>,
);
