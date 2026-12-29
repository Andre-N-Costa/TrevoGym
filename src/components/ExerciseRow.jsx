// ExerciseRow.jsx: one exercise of the list.
//
//   Barbell Squat                     name                         ( + )
//   Quadriceps                        the muscles it works the most
//   Also: Calves, Glutes              the ones that help (if there are any)
//   Barbell                           equipment
//   Edit                              only in the exercises you created
//
// The button shows "+", or "✓" when the exercise is already chosen.

import { getMuscleNames } from "../texts/TextFormat.js";
import { getText } from "../texts/TextProperties.js";

export default function ExerciseRow({ exercise, is_chosen, onTap, onEdit }) {
  const { name, equipment, primaryMuscles, secondaryMuscles, isOwn } = exercise;

  return (
    <li className="row">
      <div className="row_main">
        <strong>{name}</strong>
        <span className="main_muscles">{getMuscleNames(primaryMuscles)}</span>
        {secondaryMuscles.length > 0 && (
          <span className="muted">
            {getText("exercises.also", getMuscleNames(secondaryMuscles))}
          </span>
        )}
        <span className="muted">{getText(`equipment.${equipment}`)}</span>
        {isOwn && (
          <button className="link" type="button" onClick={onEdit}>
            {getText("own_exercise.edit")}
          </button>
        )}
      </div>
      <button
        className={is_chosen ? "round active" : "round"}
        type="button"
        aria-label={getText("exercises.choose", name)}
        aria-pressed={is_chosen}
        onClick={onTap}
      >
        {is_chosen ? "✓" : "+"}
      </button>
    </li>
  );
}
