// WorkoutScreen.jsx: the "Workout" screen. You write down what you do in the gym.
//
//   Monday              2/12   the day, and how many sets are done
//   [ 28/12/2026 ]  Today      the date; tap it to change an older one
//   Mon Tue Wed ...            the week of that date
//      28  29  30
//   Plan: [ Monday ]           which day of the plan (opens on the one of that date)
//   [ exercises of that day ]  one WorkoutExerciseCard each, only one open
//   Also done on this date     exercises that are not in that day of the plan
//
// The date and the plan are two choices: on a Tuesday you can do the plan of Monday,
// and it is saved on Tuesday. A text says so when the two are different.

import { useState } from "react";
import DateField from "../components/DateField.jsx";
import DayPicker from "../components/DayPicker.jsx";
import Icon from "../components/Icon.jsx";
import ScreenFrame from "../components/ScreenFrame.jsx";
import WorkoutExerciseCard from "../components/WorkoutExerciseCard.jsx";
import { useAppData } from "../AppData.js";
import {
  getDayExercises,
  getOtherExercises,
  getSetsOfDay,
  getWeekDates,
} from "../Calculations.js";
import useToday from "../hooks/UseToday.js";
import {
  getDayName,
  getFullDateText,
  getWeekDay,
  readDateKey,
  week_days,
} from "../TextFormat.js";
import { getText } from "../TextProperties.js";

export default function WorkoutScreen({ onTabOpen }) {
  const today = useToday();
  // key: a new day starts the screen again, on the right date
  return <WorkoutOfDate key={today} today={today} onTabOpen={onTabOpen} />;
}

function WorkoutOfDate({ today, onTabOpen }) {
  const plan_exercises = useAppData((data) => data.plan_exercises);
  const workout_sets = useAppData((data) => data.workout_sets);
  const [chosen_date, setChosenDate] = useState(today);
  const [plan_day, setPlanDay] = useState(getWeekDay(readDateKey(today)));

  const date_day = getWeekDay(readDateKey(chosen_date));
  const week_dates = getWeekDates(chosen_date);
  const day_exercises = getDayExercises(plan_exercises, plan_day);
  const other_exercises = getOtherExercises(workout_sets, chosen_date, day_exercises);

  let planned_count = 0;
  let done_count = 0;
  let current_id = null; // the first exercise that still has sets to do
  for (const { exerciseId, sets } of day_exercises) {
    const done_sets = getSetsOfDay(workout_sets, chosen_date, exerciseId);
    planned_count += sets;
    done_count += done_sets.length;
    if (done_sets.length < sets) current_id ??= exerciseId;
  }

  function onDateChange(new_date) {
    setChosenDate(new_date);
    setPlanDay(getWeekDay(readDateKey(new_date)));
  }

  // key: another date or day starts the cards again, without what was being typed
  const makeCard = (plan_exercise) => (
    <WorkoutExerciseCard
      key={`${chosen_date} ${plan_day} ${plan_exercise.exerciseId}`}
      plan_exercise={plan_exercise}
      date={chosen_date}
      starts_open={plan_exercise.exerciseId === current_id}
    />
  );

  return (
    <ScreenFrame
      title={getDayName(date_day)}
      subtitle={
        <div className="date_row">
          <label className="date_field">
            <Icon name="calendar" />
            <DateField
              label={getText("workout.date")}
              date={chosen_date}
              last_date={today}
              onDateChange={onDateChange}
            />
          </label>
          {chosen_date !== today && (
            <button className="link" type="button" onClick={() => onDateChange(today)}>
              {getText("workout.today")}
            </button>
          )}
        </div>
      }
      action={
        planned_count > 0 && (
          <span
            className="pill"
            role="status"
            aria-label={getText("workout.done_sets", done_count, planned_count)}
          >
            {getText("workout.count", done_count, planned_count)}
          </span>
        )
      }
    >
      <DayPicker
        chosen_day={date_day}
        week_dates={week_dates}
        last_date={today}
        onDayTap={(day) => onDateChange(week_dates[day])}
      />

      <label className="plan_choice">
        <span className="muted">{getText("workout.plan_of")}</span>
        <select
          value={plan_day}
          onChange={(change_event) => setPlanDay(Number(change_event.target.value))}
        >
          {week_days.map((day) => (
            <option key={day} value={day}>
              {getDayName(day)}
            </option>
          ))}
        </select>
      </label>
      {plan_day !== date_day && day_exercises.length > 0 && (
        <p className="muted other_day">
          {getText("workout.other_day", getDayName(plan_day), getFullDateText(chosen_date))}
        </p>
      )}

      {day_exercises.length === 0 && (
        <>
          <p className="muted">{getText("workout.empty_day", getDayName(plan_day))}</p>
          <button className="secondary" type="button" onClick={() => onTabOpen("tab.plans")}>
            {getText("workout.open_plans")}
          </button>
        </>
      )}
      {day_exercises.map(makeCard)}

      {other_exercises.length > 0 && <h2>{getText("workout.other_exercises")}</h2>}
      {other_exercises.map(makeCard)}
    </ScreenFrame>
  );
}
