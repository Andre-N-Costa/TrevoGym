// DateField.jsx: a field to choose a date up to today. The phone opens its own
// calendar. The parent keeps the date ("2026-12-28").
//
// It only tells the parent about a real date. One that is half written, empty or in
// the future stays in the field, and when you leave it the chosen date is back.

import { useState } from "react";

export default function DateField({ label, date, last_date, onDateChange }) {
  const [typed_date, setTypedDate] = useState(null); // null = nothing: shows "date"

  function onFieldChange(change_event) {
    const { value, validity } = change_event.target;
    const is_right = value !== "" && validity.valid; // the browser checks min and max
    setTypedDate(is_right ? null : value);
    if (is_right) onDateChange(value);
  }

  return (
    <input
      type="date"
      aria-label={label}
      min="2000-01-01"
      max={last_date}
      value={typed_date ?? date}
      onChange={onFieldChange}
      onBlur={() => setTypedDate(null)}
    />
  );
}
