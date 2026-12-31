// SettingsScreen.jsx: the "Settings" screen.
//
//   [ Account ]    your data online, the same in all your devices (AccountCard.jsx)
//   [ Language ]   changes every text at once
//   [ Logs ]       what happened in the app, one file for each of the last 7 days
//   Version 1.0    of the app (Version.js)

import { useState } from "react";
import AccountCard from "../components/AccountCard.jsx";
import ScreenFrame from "../components/ScreenFrame.jsx";
import { changeLanguage, useAppData } from "../data/AppData.js";
import { saveFiles } from "../data/FileShare.js";
import { readLogFiles, writeError } from "../logs/Log.js";
import { getText, languages } from "../texts/TextProperties.js";
import { app_version } from "../Version.js";

export default function SettingsScreen({ onTabOpen }) {
  return (
    <ScreenFrame title={getText("tab.settings")}>
      <AccountCard onTabOpen={onTabOpen} />
      <LanguageCard />
      <LogCard />
      <p className="muted app_version">{getText("settings.version", app_version)}</p>
    </ScreenFrame>
  );
}

function LanguageCard() {
  const language = useAppData((data) => data.language);

  return (
    <section className="card settings_card">
      <h2>{getText("settings.language")}</h2>
      {/* Each one is written in its own language, so you always find yours */}
      <select
        aria-label={getText("settings.language")}
        value={language}
        onChange={(change_event) => changeLanguage(change_event.target.value)}
      >
        {languages.map((name) => (
          <option key={name} value={name}>
            {getText(`settings.language_${name}`)}
          </option>
        ))}
      </select>
    </section>
  );
}

function LogCard() {
  const [has_error, setHasError] = useState(false);

  async function onExport() {
    setHasError(false);
    try {
      await saveFiles(await readLogFiles());
    } catch (export_error) {
      writeError("logs: not saved", export_error);
      setHasError(true);
    }
  }

  return (
    <section className="card settings_card">
      <h2>{getText("log.title")}</h2>
      <p className="muted">{getText("log.explanation")}</p>
      <button className="secondary" type="button" onClick={onExport}>
        {getText("log.export")}
      </button>
      {has_error && <p role="alert">{getText("log.export_error")}</p>}
    </section>
  );
}
