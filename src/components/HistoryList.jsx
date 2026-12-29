// HistoryList.jsx: a list of dates, the newest first, with a text for each one.
// It starts with 10 and has a "Show more" button.
//
//   rows = [{ date: "2026-12-28", text: "60 kg × 10" }, ...], the oldest first

import { useState } from "react";
import { getFullDateText } from "../texts/TextFormat.js";
import { getText } from "../texts/TextProperties.js";

const page_size = 10;

export default function HistoryList({ title, rows }) {
  const [shown_count, setShownCount] = useState(page_size);

  return (
    <>
      <h3>{title}</h3>
      <ul className="history">
        {rows.toReversed().slice(0, shown_count).map(({ date, text }) => (
          <li key={date}>
            <span className="muted">{getFullDateText(date)}</span>
            <span>{text}</span>
          </li>
        ))}
      </ul>
      {rows.length > shown_count && (
        <button
          className="link"
          type="button"
          onClick={() => setShownCount(shown_count + page_size)}
        >
          {getText("common.show_more")}
        </button>
      )}
    </>
  );
}
