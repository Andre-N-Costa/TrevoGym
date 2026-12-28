// WorkoutScreen.jsx: the "Workout" screen. You write down what you do in the gym.
//
//   [ 28/12/2026 ]  Today      the date of the workout; an old one can be changed
//   Mon Tue Wed ...            which day of the plan (opens on the one of that date)
//   4 of 12 sets done
//   [ exercises of that day ]  one WorkoutExerciseCard each
//   Also done on this date     exercises that are not in that day of the plan
//
// The date and the plan are two choices: on a Tuesday you can do the plan of Monday,
// and it is saved on Tuesday. A text says so when the two are different.

import { useState } from "react";
import DateField from "../components/DateField.jsx";
import DayPicker from "../components/DayPicker.jsx";
import WorkoutExerciseCard from "../components/WorkoutExerciseCard.jsx";
import { useAppData } from "../AppData.js";
import { getDayExercises, getOtherExercises, getSetsOfDay } from "../Calculations.js";
import useToday from "../hooks/UseToday.js";
import { getDayName, getFullDateText, getWeekDay, readDateKey } from "../TextFormat.js";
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
  const [chosen_day, setChosenDay] = useState(getWeekDay(readDateKey(today)));

  const day_exercises = getDayExercises(plan_exercises, chosen_day);
  const other_exercises = getOtherExercises(workout_sets, chosen_date, day_exercises);
  const is_other_day = chosen_day !== getWeekDay(readDateKey(chosen_date));

  let planned_count = 0;
  let done_count = 0;
  for (const { exerciseId, sets } of day_exercises) {
    planned_count += sets;
    done_count += getSetsOfDay(workout_sets, chosen_date, exerciseId).length;
  }

  function onDateChange(new_date) {
    setChosenDate(new_date);
    setChosenDay(getWeekDay(readDateKey(new_date)));
  }

  // key: another date or day starts the cards again, without what was being typed
  const makeCard = (plan_exercise) => (
    <WorkoutExerciseCard
      key={`${chosen_date} ${chosen_day} ${plan_exercise.exerciseId}`}
      plan_exercise={plan_exercise}
      date={chosen_date}
    />
  );

  return (
    <>
      <div className="date_row">
        <DateField
          label={getText("workout.date")}
          date={chosen_date}
          last_date={today}
          onDateChange={onDateChange}
        />
        {chosen_date !== today && (
          <button className="link" type="button" onClick={() => onDateChange(today)}>
            {getText("workout.today")}
          </button>
        )}
      </div>
      <DayPicker chosen_day={chosen_day} onDayTap={setChosenDay} />

      {day_exercises.length === 0 ? (
        <>
          <p className="muted">{getText("workout.empty_day", getDayName(chosen_day))}</p>
          <button className="secondary" type="button" onClick={() => onTabOpen("tab.plans")}>
            {getText("workout.open_plans")}
          </button>
        </>
      ) : (
        <p className="muted" role="status">
          {getText("workout.done_sets", done_count, planned_count)}
          {is_other_day && (
            <span className="other_day">
              {getText(
                "workout.other_day",
                getDayName(chosen_day),
                getFullDateText(chosen_date),
              )}
            </span>
          )}
        </p>
      )}
      {day_exercises.map(makeCard)}

      {other_exercises.length > 0 && <h2>{getText("workout.other_exercises")}</h2>}
      {other_exercises.map(makeCard)}
    </>
  );
}
