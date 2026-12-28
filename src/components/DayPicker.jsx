// DayPicker.jsx: the 7 days of the week, side by side.
// A dot shows the days that already have exercises. The parent keeps the choice.

import { useAppData } from "../AppData.js";
import { getDayName, week_days } from "../TextFormat.js";

export default function DayPicker({ chosen_day, onDayTap }) {
  const plan_exercises = useAppData((data) => data.plan_exercises);

  return (
    <div className="day_picker">
      {week_days.map((day) => (
        <button
          key={day}
          className={day === chosen_day ? "active" : ""}
          type="button"
          aria-label={getDayName(day)}
          aria-pressed={day === chosen_day}
          onClick={() => onDayTap(day)}
        >
          {getDayName(day).slice(0, 3)}
          <span>{plan_exercises.some((item) => item.day === day) && "•"}</span>
        </button>
      ))}
    </div>
  );
}
