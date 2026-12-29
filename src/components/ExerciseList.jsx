// ExerciseList.jsx: search field, body part filter and the exercises found.
//
//   type a name, or choose a part of the body
//     -> its state changes -> React draws again -> findExercises() gives the new list
//
// When the body part hides exercises with the name you typed, a button says
// how many and shows them.
//
// It does not know what the choice is for. The parent gives it:
//   title          what is shown at the top ("Monday")
//   chosen_ids     the exercises that show a "✓"
//   onExerciseTap  what to do when one is tapped
//   onClose        what "Done" does, and the back button of Android
// "Create exercise" opens OwnExerciseForm in place of the list.
//
// Only the first 50 are drawn (there are more than 900); "Show more" adds 50.

import { useRef, useState } from "react";
import BodyPartSelect from "./BodyPartSelect.jsx";
import ExerciseRow from "./ExerciseRow.jsx";
import OwnExerciseForm from "./OwnExerciseForm.jsx";
import ScreenFrame from "./ScreenFrame.jsx";
import { useAppData } from "../data/AppData.js";
import { findExercises } from "../data/ExerciseSearch.js";
import useBackButton from "../hooks/UseBackButton.js";
import { getText } from "../texts/TextProperties.js";

const page_size = 50;

export default function ExerciseList({ title, chosen_ids, onExerciseTap, onClose }) {
  useBackButton(onClose);
  useAppData((data) => data.own_exercises); // draws again when they change
  const [search_text, setSearchText] = useState("");
  const [chosen_area, setChosenArea] = useState(""); // "" = the whole body
  const [shown_count, setShownCount] = useState(page_size);
  const [form_exercise, setFormExercise] = useState(null); // null = form closed
  const search_ref = useRef(null); // the <div> with the search field

  const found_exercises = findExercises(search_text, chosen_area);
  const shown_exercises = found_exercises.slice(0, shown_count);

  // Exercises with this name that the chosen body part leaves out
  const hidden_count =
    search_text.trim() === ""
      ? 0
      : findExercises(search_text, "").length - found_exercises.length;

  function onSearchChange(change_event) {
    setSearchText(change_event.target.value);
    showFirstExercises();
  }

  function onAreaChange(new_area) {
    setChosenArea(new_area);
    showFirstExercises();
  }

  // A new search starts again from the first 50, at the top of the list.
  // The part that scrolls is the .screen_body around this list (ScreenFrame.jsx).
  function showFirstExercises() {
    setShownCount(page_size);
    search_ref.current.closest(".screen_body").scrollTop = 0;
  }

  // A new exercise is chosen right away; one that only changed stays as it was
  function onOwnExerciseSaved(exercise_id) {
    if (!form_exercise.id) onExerciseTap(exercise_id);
    setFormExercise(null);
  }

  if (form_exercise) {
    return (
      <OwnExerciseForm
        exercise={form_exercise}
        onSave={onOwnExerciseSaved}
        onClose={() => setFormExercise(null)}
      />
    );
  }

  return (
    <ScreenFrame
      title={title}
      subtitle={
        <span role="status">{getText("exercises.found", found_exercises.length)}</span>
      }
      action={
        <button className="pill" type="button" onClick={onClose}>
          {getText("common.done")}
        </button>
      }
    >
      <div className="exercise_search" ref={search_ref}>
        <input
          type="search"
          placeholder={getText("exercises.search")}
          aria-label={getText("exercises.search")}
          autoComplete="off"
          autoCorrect="off"
          value={search_text}
          onChange={onSearchChange}
        />
        <BodyPartSelect chosen_area={chosen_area} onAreaChange={onAreaChange} />
        {hidden_count > 0 && (
          <button
            className="link hidden_exercises"
            type="button"
            onClick={() => onAreaChange("")}
          >
            {getText("exercises.hidden", hidden_count)}
          </button>
        )}
      </div>

      {found_exercises.length > 0 && (
        <ul className="card list">
          {shown_exercises.map((exercise) => (
            <ExerciseRow
              key={exercise.id}
              exercise={exercise}
              is_chosen={chosen_ids.includes(exercise.id)}
              onTap={() => onExerciseTap(exercise.id)}
              onEdit={() => setFormExercise(exercise)}
            />
          ))}
        </ul>
      )}

      {found_exercises.length > shown_count && (
        <button
          className="secondary show_more"
          type="button"
          onClick={() => setShownCount(shown_count + page_size)}
        >
          {getText("common.show_more")}
        </button>
      )}

      <button
        className="secondary create_exercise"
        type="button"
        onClick={() => setFormExercise({ name: search_text.trim() })}
      >
        {getText("own_exercise.create")}
      </button>
    </ScreenFrame>
  );
}
