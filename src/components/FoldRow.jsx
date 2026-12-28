// FoldRow.jsx: a row with a name, that opens and closes when you tap it.
//
//   Barbell Squat              2/3  v     title, side_text
//   Last time: 60 kg × 10, 8              subtitle
//   [ children ]                          only when it is open
//
//   group         opening one closes the others of the same group
//   starts_open   true = it is already open the first time it appears
//
// It is a normal <details>: the browser opens, closes and groups them.

import { useState } from "react";
import Icon from "./Icon.jsx";

// After the tap, brings the row into view: the one that closed above moved it
function showRow(click_event) {
  const title_element = click_event.currentTarget;
  requestAnimationFrame(() => {
    title_element.parentElement.scrollIntoView({ block: "nearest" });
    title_element.scrollIntoView({ block: "nearest" });
  });
}

export default function FoldRow({
  className,
  group,
  title,
  subtitle,
  side_text,
  starts_open = false,
  children,
}) {
  // Only the first value counts: after that, only your taps open and close it
  const [is_open_at_first] = useState(starts_open);

  return (
    <details className={`fold_row ${className}`} name={group} open={is_open_at_first}>
      <summary onClick={showRow}>
        <div className="row_main">
          <strong>{title}</strong>
          <span className="muted">{subtitle}</span>
        </div>
        <span className="side_text">{side_text}</span>
        <Icon name="chevron" />
      </summary>
      {children}
    </details>
  );
}
