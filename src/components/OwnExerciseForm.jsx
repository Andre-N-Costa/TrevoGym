// OwnExerciseForm.jsx: form to create, change or delete an exercise of yours.
//
//   exercise   the one to change, or only { name: "what you searched" } for a new one
//   onSave     called with the id of the saved exercise
//   onClose    called when it closes without saving, or after deleting

import ScreenFrame from "./ScreenFrame.jsx";
import { deleteOwnExercise, saveOwnExercise } from "../data/AppData.js";
import { body_parts, equipment_types } from "../data/ExerciseSearch.js";
import useBackButton from "../hooks/UseBackButton.js";
import { getText } from "../texts/TextProperties.js";

const all_muscles = body_parts.flatMap((part) => part.muscles);

export default function OwnExerciseForm({ exercise, onSave, onClose }) {
  useBackButton(onClose);

  // React calls this with what is in the fields, by their "name"
  function saveForm(form_data) {
    const name = form_data.get("name").trim();
    if (name === "") return;
    const saved_id = exercise.id ?? `own_${Date.now()}`; // new: the time is its id
    saveOwnExercise({
      id: saved_id,
      isOwn: true,
      name,
      equipment: form_data.get("equipment"),
      primaryMuscles: [form_data.get("muscle")],
      secondaryMuscles: [],
      isTimed: form_data.get("counts") === "seconds",
    });
    onSave(saved_id);
  }

  function onDelete() {
    if (!window.confirm(getText("own_exercise.delete_confirm", exercise.name))) return;
    deleteOwnExercise(exercise.id);
    onClose();
  }

  return (
    <ScreenFrame title={getText(exercise.id ? "own_exercise.edit" : "own_exercise.create")}>
      <form className="card own_exercise" action={saveForm}>
        <label>
          {getText("own_exercise.name")}
          <input name="name" defaultValue={exercise.name} maxLength={60} required />
        </label>
        <KeySelect
          name="muscle"
          label={getText("own_exercise.muscle")}
          text_key_start="muscle."
          options={all_muscles}
          default_option={exercise.primaryMuscles?.[0]}
        />
        <KeySelect
          name="equipment"
          label={getText("own_exercise.equipment")}
          text_key_start="equipment."
          options={equipment_types}
          default_option={exercise.equipment}
        />
        <KeySelect
          name="counts"
          label={getText("own_exercise.counts")}
          text_key_start="common."
          options={["reps", "seconds"]}
          default_option={exercise.isTimed ? "seconds" : "reps"}
        />
        <button className="primary">{getText("common.save")}</button>
        <button className="secondary" type="button" onClick={onClose}>
          {getText("common.cancel")}
        </button>
        {exercise.id && (
          <button className="danger" type="button" onClick={onDelete}>
            {getText("own_exercise.delete")}
          </button>
        )}
      </form>
    </ScreenFrame>
  );
}

// A menu whose texts are text_key_start + option: "muscle." + "chest"
function KeySelect({ name, label, text_key_start, options, default_option }) {
  return (
    <label>
      {label}
      <select name={name} defaultValue={default_option}>
        {options.map((option) => (
          <option key={option} value={option}>
            {getText(text_key_start + option)}
          </option>
        ))}
      </select>
    </label>
  );
}
