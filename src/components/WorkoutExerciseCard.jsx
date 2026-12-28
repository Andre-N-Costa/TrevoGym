// WorkoutExerciseCard.jsx: one exercise of the workout of a date.
//
//   Barbell Squat
//   Last time (21/12): 60 kg × 10, 60 kg × 8
//      kg      reps
//   1  [60]    [10]   ( ✓ )     one SetRow for each set of the plan
//   2  [60]    [10]   ( ✓ )
//   Add set                     when you do more than planned

import { useState } from "react";
import SetRow from "./SetRow.jsx";
import { useAppData } from "../AppData.js";
import { getLastSets, getSetsOfDay, getSuggestedSet } from "../Calculations.js";
import { getExercise } from "../ExerciseSearch.js";
import { getCountName, getDateText, getSetText } from "../TextFormat.js";
import { getText } from "../TextProperties.js";

export default function WorkoutExerciseCard({ plan_exercise, date }) {
  const { exerciseId, sets, reps } = plan_exercise;
  const { name, isTimed } = getExercise(exerciseId);
  const workout_sets = useAppData((data) => data.workout_sets);
  const [extra_count, setExtraCount] = useState(0); // sets added with "Add set"

  const done_sets = getSetsOfDay(workout_sets, date, exerciseId);
  const last_sets = getLastSets(workout_sets, date, exerciseId);

  // An extra set that is already saved is always shown
  const row_count = Math.max(sets + extra_count, done_sets.at(-1)?.set ?? 0);
  const set_numbers = Array.from({ length: row_count }, (_, index) => index + 1);

  return (
    <div className="card workout_exercise">
      <strong>{name}</strong>
      <span className="muted">
        {last_sets.length === 0
          ? getText("workout.first_time")
          : getText(
              "workout.last_time",
              getDateText(last_sets[0].date),
              last_sets.map((item) => getSetText(item, isTimed)).join(", "),
            )}
      </span>

      <div className="set_row muted">
        <span />
        <span>{getText("workout.weight")}</span>
        <span>{getCountName(isTimed)}</span>
      </div>
      {set_numbers.map((set_number) => (
        <SetRow
          key={set_number}
          date={date}
          exercise_id={exerciseId}
          is_timed={isTimed}
          set_number={set_number}
          done_set={done_sets.find((item) => item.set === set_number)}
          suggested_set={getSuggestedSet(set_number, done_sets, last_sets, reps)}
        />
      ))}

      <button
        className="link"
        type="button"
        onClick={() => setExtraCount(row_count + 1 - sets)}
      >
        {getText("workout.add_set")}
      </button>
    </div>
  );
}
