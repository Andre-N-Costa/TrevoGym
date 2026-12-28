// SettingsScreen.jsx: the "Settings" screen.
//
//   [ Language ]   changes every text at once
//   [ Backup ]     your data in a file: to keep, or to move to another device

import { useRef, useState } from "react";
import ScreenFrame from "../components/ScreenFrame.jsx";
import { changeLanguage, loadBackup, useAppData } from "../AppData.js";
import { exportBackup, readBackupText } from "../Backup.js";
import { getText, languages } from "../TextProperties.js";

export default function SettingsScreen() {
  return (
    <ScreenFrame title={getText("tab.settings")}>
      <LanguageCard />
      <BackupCard />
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
    } catch {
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
        await loadBackup(backup);
        setMessageKey("backup.import_done");
      }
    } catch {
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
