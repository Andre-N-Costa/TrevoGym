// PlanExerciseCard.jsx: one exercise of a day, with its sets and reps.
// Every tap is saved right away, there is no "Save" button.

import NumberStepper from "./NumberStepper.jsx";
import { changePlanExercise, removePlanExercise } from "../AppData.js";
import { getExercise } from "../ExerciseSearch.js";
import { getMuscleNames } from "../TextFormat.js";
import { getText } from "../TextProperties.js";

export default function PlanExerciseCard({ plan_exercise }) {
  const { day, exerciseId, sets, reps } = plan_exercise;
  const exercise = getExercise(exerciseId);

  return (
    <div className="card plan_exercise">
      <strong>{exercise.name}</strong>
      <span className="main_muscles">{getMuscleNames(exercise.primaryMuscles)}</span>
      <div className="steppers">
        <NumberStepper
          label={getText("plans.sets")}
          value={sets}
          onChange={(new_sets) => changePlanExercise(day, exerciseId, { sets: new_sets })}
        />
        <NumberStepper
          label={getText("plans.reps")}
          value={reps}
          onChange={(new_reps) => changePlanExercise(day, exerciseId, { reps: new_reps })}
        />
      </div>
      <button
        className="danger"
        type="button"
        onClick={() => removePlanExercise(day, exerciseId)}
      >
        {getText("plans.remove")}
      </button>
    </div>
  );
}
