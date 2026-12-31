// DayPicker.jsx: the 7 days of the week, side by side.
// A dot shows the days that already have exercises. The parent keeps the choice.
//
//   week_dates   the 7 dates of one week, to show their numbers (optional)
//   friend_plan  the plan of a friend, for the dots, in place of yours (optional)
//   last_date    the days after this one cannot be chosen (only with week_dates)

import { useAppData } from "../data/AppData.js";
import { getDayName, getFullDateText, week_days } from "../texts/TextFormat.js";

export default function DayPicker({
  chosen_day,
  onDayTap,
  week_dates,
  friend_plan,
  last_date,
}) {
  const my_plan = useAppData((data) => data.plan_exercises);
  const plan_exercises = friend_plan ?? my_plan;

  return (
    <div className="day_picker">
      {week_days.map((day) => {
        const date = week_dates?.[day];
        const day_name = getDayName(day);
        return (
          <button
            key={day}
            className={day === chosen_day ? "active" : ""}
            type="button"
            aria-label={date ? `${day_name}, ${getFullDateText(date)}` : day_name}
            aria-pressed={day === chosen_day}
            disabled={date > last_date}
            onClick={() => onDayTap(day)}
          >
            {day_name.slice(0, 3)}
            {date && <strong>{Number(date.slice(-2))}</strong>}
            <span>{plan_exercises.some((item) => item.day === day) && "•"}</span>
          </button>
        );
      })}
    </div>
  );
}
