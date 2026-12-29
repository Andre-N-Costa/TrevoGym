// WorkoutScreen.jsx: the "Workout" screen. You write down what you do in the gym.
//
//   Tuesday             2/12   the day, its date, and how many sets are done
//   29/12/2026
//   Mon Tue Wed ...            this week; tap an older day to correct it
//    28  29  30
//   [ exercises ]              one WorkoutExerciseCard each, only one open
//
// The exercises are the ones in the plan of that day, and everything else that you did
// on that date. The plan itself is seen and changed in the "Plans" screen.

import { useState } from "react";
import DayPicker from "../components/DayPicker.jsx";
import ScreenFrame from "../components/ScreenFrame.jsx";
import WorkoutExerciseCard from "../components/WorkoutExerciseCard.jsx";
import { useAppData } from "../data/AppData.js";
import { getDateExercises, getSetsOfDay, getWeekDates } from "../data/Calculations.js";
import useToday from "../hooks/UseToday.js";
import { getDayName, getFullDateText, getWeekDay, readDateKey } from "../texts/TextFormat.js";
import { getText } from "../texts/TextProperties.js";

export default function WorkoutScreen({ onTabOpen }) {
  const today = useToday();
  // key: a new day starts the screen again, on the right date
  return <WorkoutOfDate key={today} today={today} onTabOpen={onTabOpen} />;
}

function WorkoutOfDate({ today, onTabOpen }) {
  const plan_exercises = useAppData((data) => data.plan_exercises);
  const workout_sets = useAppData((data) => data.workout_sets);
  const [chosen_date, setChosenDate] = useState(today);

  const chosen_day = getWeekDay(readDateKey(chosen_date));
  const week_dates = getWeekDates(today);
  const exercises = getDateExercises(plan_exercises, workout_sets, chosen_date);

  let set_count = 0;
  let done_count = 0;
  let current_id = null; // the first exercise that still has sets to do
  for (const { exerciseId, sets } of exercises) {
    const done_sets = getSetsOfDay(workout_sets, chosen_date, exerciseId);
    set_count += Math.max(sets, done_sets.length); // you can do more than planned
    done_count += done_sets.length;
    if (done_sets.length < sets) current_id ??= exerciseId;
  }

  return (
    <ScreenFrame
      title={getDayName(chosen_day)}
      subtitle={getFullDateText(chosen_date)}
      action={
        set_count > 0 && (
          <span
            className="pill"
            role="status"
            aria-label={getText("workout.done_sets", done_count, set_count)}
          >
            {getText("workout.count", done_count, set_count)}
          </span>
        )
      }
    >
      <DayPicker
        chosen_day={chosen_day}
        week_dates={week_dates}
        last_date={today}
        onDayTap={(day) => setChosenDate(week_dates[day])}
      />

      {exercises.length === 0 && (
        <>
          <p className="muted">{getText("workout.empty_day", getDayName(chosen_day))}</p>
          <button className="secondary" type="button" onClick={() => onTabOpen("tab.plans")}>
            {getText("workout.open_plans")}
          </button>
        </>
      )}
      {/* key: another date starts the cards again, without what was being typed */}
      {exercises.map((exercise) => (
        <WorkoutExerciseCard
          key={`${chosen_date} ${exercise.exerciseId}`}
          plan_exercise={exercise}
          date={chosen_date}
          starts_open={exercise.exerciseId === current_id}
        />
      ))}
    </ScreenFrame>
  );
}
