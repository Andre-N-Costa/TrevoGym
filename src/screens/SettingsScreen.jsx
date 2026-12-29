// SettingsScreen.jsx: the "Settings" screen.
//
//   [ Account ]    your data online, the same in all your devices (AccountCard.jsx)
//   [ Language ]   changes every text at once
//   [ Backup ]     your data in a file: to keep, or to move to another device
//   [ Logs ]       what happened in the app, one file for each of the last 7 days
//   Version 1.0    of the app (Version.js)

import { useRef, useState } from "react";
import AccountCard from "../components/AccountCard.jsx";
import ScreenFrame from "../components/ScreenFrame.jsx";
import { changeLanguage, loadBackup, useAppData } from "../data/AppData.js";
import { exportBackup, readBackupText } from "../data/Backup.js";
import { saveFiles } from "../data/FileShare.js";
import { readLogFiles, writeError, writeWarning } from "../logs/Log.js";
import { getText, languages } from "../texts/TextProperties.js";
import { app_version } from "../Version.js";

export default function SettingsScreen({ onTabOpen }) {
  return (
    <ScreenFrame title={getText("tab.settings")}>
      <AccountCard onTabOpen={onTabOpen} />
      <LanguageCard />
      <BackupCard />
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

function BackupCard() {
  const [message_key, setMessageKey] = useState(""); // "" = no message
  const file_input_ref = useRef(null); // the file menu, which is hidden

  async function onExport() {
    setMessageKey("");
    try {
      await exportBackup();
    } catch (export_error) {
      writeError("backup: file not made", export_error);
      setMessageKey("backup.export_error");
    }
  }

  async function onFileChosen(change_event) {
    const file_input = change_event.target;
    const chosen_file = file_input.files[0];
    if (!chosen_file) return;
    setMessageKey("");
    try {
      const backup = readBackupText(await chosen_file.text());
      if (window.confirm(getText("backup.import_confirm"))) {
        loadBackup(backup);
        setMessageKey("backup.import_done");
      }
    } catch (import_error) {
      writeWarning("backup: file refused", { reason: String(import_error) });
      setMessageKey("backup.wrong_file");
    }
    file_input.value = ""; // so the same file can be chosen again
  }

  return (
    <section className="card settings_card">
      <h2>{getText("backup.title")}</h2>
      <p className="muted">{getText("backup.explanation")}</p>
      <button className="primary" type="button" onClick={onExport}>
        {getText("backup.export")}
      </button>
      <button
        className="secondary"
        type="button"
        onClick={() => file_input_ref.current.click()}
      >
        {getText("backup.import")}
      </button>
      <input
        ref={file_input_ref}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={onFileChosen}
      />
      {message_key && <p role="status">{getText(message_key)}</p>}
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
