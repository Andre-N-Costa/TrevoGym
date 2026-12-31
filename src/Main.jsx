// Main.jsx: the first file that runs. It tells React to draw <App />
// inside <div id="root"> of index.html.

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { startAccount } from "./online/Account.js";
import { startExercises } from "./online/OnlineExercises.js";
import App from "./App.jsx";
import ErrorScreen from "./components/ErrorScreen.jsx";
import { useAppData } from "./data/AppData.js";
import { startLog } from "./logs/Log.js";
import { getText } from "./texts/TextProperties.js";
import "./Styles.css";

startLog(); // before anything is drawn, so an error there is also in the logs
startAccount();
startExercises();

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
    <ErrorScreen>
      <App />
    </ErrorScreen>
  </StrictMode>,
);
