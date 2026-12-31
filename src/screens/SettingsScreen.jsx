// SettingsScreen.jsx: the "Settings" screen.
//
//   [ Account ]    your data online, the same in all your devices (AccountCard.jsx)
//   [ Language ]   changes every text at once
//   Version 1.0    of the app (Version.js)

import AccountCard from "../components/AccountCard.jsx";
import ScreenFrame from "../components/ScreenFrame.jsx";
import { changeLanguage, useAppData } from "../data/AppData.js";
import { getText, languages } from "../texts/TextProperties.js";
import { app_version } from "../Version.js";

export default function SettingsScreen({ onTabOpen }) {
  return (
    <ScreenFrame title={getText("tab.settings")}>
      <AccountCard onTabOpen={onTabOpen} />
      <LanguageCard />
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
