// PlanExerciseCard.jsx: one exercise of a day, with its sets and reps (or seconds).
// Every tap is saved right away, there is no "Save" button.
//
//   previous_exercise, next_exercise   the ones above and below it in the same day,
//                                      to change places with "↑" and "↓"

import NumberStepper from "./NumberStepper.jsx";
import { changePlanExercise, removePlanExercise, swapPlanExercises } from "../AppData.js";
import { getExercise } from "../ExerciseSearch.js";
import { getCountName, getDayName, getMuscleNames } from "../TextFormat.js";
import { getText } from "../TextProperties.js";

export default function PlanExerciseCard({ plan_exercise, previous_exercise, next_exercise }) {
  const { day, exerciseId, sets, reps } = plan_exercise;
  const { name, primaryMuscles, isTimed } = getExercise(exerciseId);

  function onRemove() {
    const question = getText("plans.remove_confirm", name, getDayName(day));
    if (window.confirm(question)) removePlanExercise(day, exerciseId);
  }

  return (
    <div className="card plan_exercise">
      <div className="plan_title">
        <strong>{name}</strong>
        <button
          type="button"
          aria-label={getText("plans.move_up", name)}
          disabled={!previous_exercise}
          onClick={() => swapPlanExercises(plan_exercise, previous_exercise)}
        >
          ↑
        </button>
        <button
          type="button"
          aria-label={getText("plans.move_down", name)}
          disabled={!next_exercise}
          onClick={() => swapPlanExercises(plan_exercise, next_exercise)}
        >
          ↓
        </button>
      </div>
      <span className="main_muscles">{getMuscleNames(primaryMuscles)}</span>
      <div className="steppers">
        <NumberStepper
          label={getText("plans.sets")}
          value={sets}
          onChange={(new_sets) => changePlanExercise(day, exerciseId, { sets: new_sets })}
        />
        <NumberStepper
          label={getCountName(isTimed)}
          value={reps}
          step={isTimed ? 5 : 1}
          highest={isTimed ? 600 : 99}
          onChange={(new_reps) => changePlanExercise(day, exerciseId, { reps: new_reps })}
        />
      </div>
      <button className="danger" type="button" onClick={onRemove}>
        {getText("plans.remove")}
      </button>
    </div>
  );
}
