// PlansScreen.jsx: the "Plans" screen, with the plan of the week.
//
//   Plans                   + Add   opens ExerciseList in place of the plan
//   Monday: Chest, Triceps         always one line: a tap shows the rest (OneLineText)
//   Mon Tue Wed Thu Fri Sat Sun     DayPicker: chooses the day
//   [ exercises of that day ]       one PlanExerciseRow each

import { useState } from "react";
import DayPicker from "../components/DayPicker.jsx";
import ExerciseList from "../components/ExerciseList.jsx";
import OneLineText from "../components/OneLineText.jsx";
import PlanExerciseRow from "../components/PlanExerciseRow.jsx";
import ScreenFrame from "../components/ScreenFrame.jsx";
import { addPlanExercise, removePlanExercise, useAppData } from "../data/AppData.js";
import { getDayExercises } from "../data/Calculations.js";
import { getExercise } from "../data/ExerciseSearch.js";
import { getDayName, getMuscleNames, getWeekDay } from "../texts/TextFormat.js";
import { getText } from "../texts/TextProperties.js";

export default function PlansScreen() {
  const plan_exercises = useAppData((data) => data.plan_exercises);
  const [chosen_day, setChosenDay] = useState(getWeekDay(new Date())); // opens on today
  const [is_adding, setIsAdding] = useState(false);

  const day_name = getDayName(chosen_day);
  const day_exercises = getDayExercises(plan_exercises, chosen_day);
  const day_ids = day_exercises.map((plan_exercise) => plan_exercise.exerciseId);
  // Set = without repeated muscles
  const day_muscles = [...new Set(day_ids.flatMap((id) => getExercise(id).primaryMuscles))];

  // In the list: adds the exercise (30 seconds or 10 reps), or removes it if it is
  // already in the day
  function onExerciseTap(exercise_id) {
    if (day_ids.includes(exercise_id)) removePlanExercise(chosen_day, exercise_id);
    else addPlanExercise(chosen_day, exercise_id, getExercise(exercise_id).isTimed ? 30 : 10);
  }

  if (is_adding) {
    return (
      <ExerciseList
        title={day_name}
        chosen_ids={day_ids}
        onExerciseTap={onExerciseTap}
        onClose={() => setIsAdding(false)}
      />
    );
  }

  return (
    <ScreenFrame
      title={getText("tab.plans")}
      subtitle={
        // key: another day starts closed again
        <OneLineText
          key={chosen_day}
          text={
            day_exercises.length === 0
              ? day_name
              : getText("plans.works", day_name, getMuscleNames(day_muscles))
          }
        />
      }
      action={
        <button className="pill" type="button" onClick={() => setIsAdding(true)}>
          {getText("plans.add")}
        </button>
      }
    >
      <DayPicker chosen_day={chosen_day} onDayTap={setChosenDay} />
      {day_exercises.length === 0 ? (
        <p className="card muted">{getText("plans.empty_day", day_name)}</p>
      ) : (
        <div className="card list">
          {day_exercises.map((plan_exercise, index) => (
            <PlanExerciseRow
              key={plan_exercise.exerciseId}
              plan_exercise={plan_exercise}
              previous_exercise={day_exercises[index - 1]}
              next_exercise={day_exercises[index + 1]}
            />
          ))}
        </div>
      )}
    </ScreenFrame>
  );
}
