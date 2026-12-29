// SetRow.jsx: one set: its number, the weight, the reps (or seconds) and the "✓".
//
//   1   62,5 kg   10 rep   ( ✓ )
//
//   not done:  the fields show a suggestion; "✓" saves the set
//   done:      the fields show what is saved; changing them saves again,
//              and "✓" takes the set out
//   wrong:     a number that cannot be saved gets a red field, and a text says why

import { useState } from "react";
import { removeWorkoutSet, saveWorkoutSet } from "../data/AppData.js";
import { writeWarning } from "../logs/Log.js";
import { formatNumber, getCountName, readNumber } from "../texts/TextFormat.js";
import { getText } from "../texts/TextProperties.js";

// What can be saved: 0 to 999 kg, and 1 to 999 whole reps (or seconds)
const isRightWeight = (weight) => weight >= 0 && weight <= 999;
const isRightCount = (reps) => Number.isInteger(reps) && reps >= 1 && reps <= 999;

export default function SetRow({
  date,
  exercise_id,
  is_timed,
  set_number,
  done_set,
  suggested_set,
}) {
  // What you are typing. null = nothing: the field shows the saved set or the suggestion
  const [typed_weight, setTypedWeight] = useState(null);
  const [typed_reps, setTypedReps] = useState(null);
  const [was_tapped, setWasTapped] = useState(false); // no warning before the first "✓"

  const shown_set = done_set ?? suggested_set;
  const weight_text = typed_weight ?? formatNumber(shown_set.weight);
  const reps_text = typed_reps ?? formatNumber(shown_set.reps);

  const can_warn = was_tapped || Boolean(done_set);
  const is_weight_wrong = can_warn && !isRightWeight(readNumber(weight_text));
  const is_reps_wrong = can_warn && !isRightCount(readNumber(reps_text));

  // Only right numbers are saved
  function saveSet(new_weight_text, new_reps_text) {
    const weight = readNumber(new_weight_text);
    const reps = readNumber(new_reps_text);
    if (!isRightWeight(weight) || !isRightCount(reps)) {
      writeWarning("workout: set refused", { exercise_id, new_weight_text, new_reps_text });
      return false;
    }
    saveWorkoutSet({ date, exerciseId: exercise_id, set: set_number, weight, reps });
    return true;
  }

  function onWeightChange(new_text) {
    setTypedWeight(new_text);
    if (done_set) saveSet(new_text, reps_text);
  }

  function onRepsChange(new_text) {
    setTypedReps(new_text);
    if (done_set) saveSet(weight_text, new_text);
  }

  // Forgets what was typed, so the fields show what is really saved
  function forgetTyped() {
    setTypedWeight(null);
    setTypedReps(null);
  }

  function onDoneTap() {
    setWasTapped(true);
    if (done_set) removeWorkoutSet(date, exercise_id, set_number);
    else if (saveSet(weight_text, reps_text)) forgetTyped();
  }

  return (
    <div className={done_set ? "set_row done" : "set_row"}>
      <span className="muted">{set_number}</span>
      <SetField
        label={getText("workout.weight")}
        unit={getText("workout.weight")}
        keyboard="decimal"
        text={weight_text}
        is_wrong={is_weight_wrong}
        onChange={onWeightChange}
        onLeave={() => done_set && forgetTyped()}
      />
      <SetField
        label={getCountName(is_timed)}
        unit={getText(is_timed ? "workout.seconds_unit" : "workout.reps_unit")}
        keyboard="numeric"
        text={reps_text}
        is_wrong={is_reps_wrong}
        onChange={onRepsChange}
        onLeave={() => done_set && forgetTyped()}
      />
      <button
        className={done_set ? "round active" : "round"}
        type="button"
        aria-label={getText("workout.set_done", set_number)}
        aria-pressed={Boolean(done_set)}
        onClick={onDoneTap}
      >
        {done_set && "✓"}
      </button>
      {(is_weight_wrong || is_reps_wrong) && (
        <p role="alert">{getText("workout.wrong_set", getCountName(is_timed))}</p>
      )}
    </div>
  );
}

// A number with its unit next to it. A tap anywhere in it opens the keyboard.
// keyboard: which one the phone opens ("decimal" has the comma)
function SetField({ label, unit, keyboard, text, is_wrong, onChange, onLeave }) {
  return (
    <label className="set_field">
      <input
        aria-label={label}
        aria-invalid={is_wrong}
        inputMode={keyboard}
        autoComplete="off"
        maxLength={6}
        // As wide as the number, so the unit stays next to it (1ch = one digit)
        style={{ width: `${Math.max(text.length, 1) + 0.2}ch` }}
        value={text}
        onFocus={(focus_event) => focus_event.target.select()} // typing replaces it all
        onChange={(change_event) => onChange(change_event.target.value)}
        onBlur={onLeave}
      />
      <span className="muted">{unit}</span>
    </label>
  );
}
