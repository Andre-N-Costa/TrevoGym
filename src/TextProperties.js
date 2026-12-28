// TextProperties.js: every text shown in the app comes from
// src/texts/Text_pt.properties (or Text_en.properties).
//
//   getText("tab.plans")         -> "Plans"
//   getText("some.key", "Squat") -> {0} in the text becomes "Squat"

import { useAppData } from "./AppData.js";
// "?raw" makes Vite give us the file as plain text
import text_pt_file from "./texts/Text_pt.properties?raw";
import text_en_file from "./texts/Text_en.properties?raw";

const texts_by_language = {
  pt: readProperties(text_pt_file),
  en: readProperties(text_en_file),
};

// ["pt", "en"]: the ones you can choose in Settings. To add one, import its file above
// and write its name in every .properties file (settings.language_<name>).
export const languages = Object.keys(texts_by_language);

// Turns "key=text" lines into { key: "text" }. Skips comments (#) and empty lines.
function readProperties(file_text) {
  const texts = {};
  for (const line of file_text.split("\n")) {
    const clean_line = line.trim();
    if (clean_line === "" || clean_line.startsWith("#")) continue;
    const equals_position = clean_line.indexOf("=");
    const key = clean_line.slice(0, equals_position).trim();
    const text = clean_line.slice(equals_position + 1).trim();
    texts[key] = text;
  }
  return texts;
}

// Returns the text of key in the language chosen in Settings, with {0}, {1}...
// replaced by values.
// If the key is missing, shows the key itself so it is easy to spot.
export function getText(key, ...values) {
  const { language } = useAppData.getState();
  let text = texts_by_language[language][key] ?? key;
  values.forEach((value, value_index) => {
    text = text.replaceAll(`{${value_index}}`, value);
  });
  return text;
}
