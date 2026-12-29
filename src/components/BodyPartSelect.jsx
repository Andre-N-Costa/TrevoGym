// BodyPartSelect.jsx: the menu to choose a part of the body, or only one muscle.
// It is a normal <select>, so the phone shows its own menu:
//
//   Whole body
//   Arms            <- title of the group (<optgroup>)
//     Arms (all)    <- only when the part has more than one muscle
//     Biceps
//     Triceps ...
//
// The parent keeps the choice: "" (whole body), "arms" or "biceps".

import { body_parts } from "../data/ExerciseSearch.js";
import { getText } from "../texts/TextProperties.js";

export default function BodyPartSelect({ chosen_area, onAreaChange }) {
  return (
    <select
      aria-label={getText("exercises.body_part")}
      value={chosen_area}
      onChange={(change_event) => onAreaChange(change_event.target.value)}
    >
      <option value="">{getText("exercises.whole_body")}</option>
      {body_parts.map((part) => {
        const part_text = getText(`body_part.${part.name}`);
        return (
          <optgroup key={part.name} label={part_text}>
            {part.muscles.length > 1 && (
              <option value={part.name}>
                {getText("exercises.all_of_part", part_text)}
              </option>
            )}
            {part.muscles.map((muscle) => (
              <option key={muscle} value={muscle}>
                {getText(`muscle.${muscle}`)}
              </option>
            ))}
          </optgroup>
        );
      })}
    </select>
  );
}
