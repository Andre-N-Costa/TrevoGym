// PlanExerciseRow.jsx: one exercise of a day of the plan. A tap opens it, to change
// it. Every change is saved right away, there is no "Save" button.
//
//   Barbell Squat          3 × 10  v
//   Quadriceps
//      Sets          Reps              (or seconds)
//    -  3  +       -  10  +
//   [↑] [↓]              Remove
//
//   previous_exercise, next_exercise   the ones above and below it in the same day,
//                                      to change places with "↑" and "↓"

import FoldRow from "./FoldRow.jsx";
import NumberStepper from "./NumberStepper.jsx";
import { changePlanExercise, removePlanExercise, swapPlanExercises } from "../data/AppData.js";
import { getExercise } from "../data/ExerciseSearch.js";
import { getCountName, getDayName, getMuscleNames } from "../texts/TextFormat.js";
import { getText } from "../texts/TextProperties.js";

export default function PlanExerciseRow({ plan_exercise, previous_exercise, next_exercise }) {
  const { day, exerciseId, sets, reps } = plan_exercise;
  const { name, primaryMuscles, isTimed } = getExercise(exerciseId);

  function onRemove() {
    const question = getText("plans.remove_confirm", name, getDayName(day));
    if (window.confirm(question)) removePlanExercise(day, exerciseId);
  }

  return (
    <FoldRow
      className="plan_exercise"
      group="plan"
      title={name}
      subtitle={getMuscleNames(primaryMuscles)}
      side_text={getText(isTimed ? "plans.timed_amount" : "plans.amount", sets, reps)}
    >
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
      <div className="plan_actions">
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
        <button className="danger" type="button" onClick={onRemove}>
          {getText("plans.remove")}
        </button>
      </div>
    </FoldRow>
  );
}
