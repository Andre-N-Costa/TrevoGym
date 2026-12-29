// WorkoutExerciseCard.jsx: one exercise of the workout of a date. A tap opens it
// and closes the one that was open.
//
//   Barbell Squat                          1/2  v
//   Last time (21/12): 60 kg × 10, 8
//   1  [60 kg]    [10 rep]   ( ✓ )     one SetRow for each set of the plan
//   2  [60 kg]    [10 rep]   (   )
//   + Add set                          when you do more than planned

import { useState } from "react";
import FoldRow from "./FoldRow.jsx";
import SetRow from "./SetRow.jsx";
import { useAppData } from "../data/AppData.js";
import { getLastSets, getSetsOfDay, getSuggestedSet } from "../data/Calculations.js";
import { getExercise } from "../data/ExerciseSearch.js";
import { getDateText, getSetsText } from "../texts/TextFormat.js";
import { getText } from "../texts/TextProperties.js";

export default function WorkoutExerciseCard({ plan_exercise, date, starts_open }) {
  const { exerciseId, sets, reps } = plan_exercise;
  const { name, isTimed } = getExercise(exerciseId);
  const workout_sets = useAppData((data) => data.workout_sets);
  const [extra_count, setExtraCount] = useState(0); // sets added with "Add set"

  const done_sets = getSetsOfDay(workout_sets, date, exerciseId);
  const last_sets = getLastSets(workout_sets, date, exerciseId);
  const last_time_text =
    last_sets.length === 0
      ? getText("workout.first_time")
      : getText(
          "workout.last_time",
          getDateText(last_sets[0].date),
          getSetsText(last_sets, isTimed),
        );

  // An extra set that is already saved is always shown
  const row_count = Math.max(sets + extra_count, done_sets.at(-1)?.set ?? 0);
  const set_numbers = Array.from({ length: row_count }, (_, index) => index + 1);

  return (
    <FoldRow
      className="card workout_exercise"
      group="workout"
      title={name}
      subtitle={last_time_text}
      side_text={getText("workout.count", done_sets.length, row_count)}
      starts_open={starts_open}
    >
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
    </FoldRow>
  );
}
