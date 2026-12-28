// PlansScreen.jsx: the "Plans" screen, with the plan of the week.
//
//   Mon Tue Wed Thu Fri Sat Sun     DayPicker: chooses the day
//   Works: Chest, Triceps
//   [ exercises of that day ]       one PlanExerciseCard each
//   Add exercise                    opens ExerciseList in place of the plan

import { useEffect, useRef, useState } from "react";
import DayPicker from "../components/DayPicker.jsx";
import ExerciseList from "../components/ExerciseList.jsx";
import PlanExerciseCard from "../components/PlanExerciseCard.jsx";
import { addPlanExercise, removePlanExercise, useAppData } from "../AppData.js";
import { getDayExercises } from "../Calculations.js";
import { getExercise } from "../ExerciseSearch.js";
import { getDayName, getMuscleNames, getWeekDay } from "../TextFormat.js";
import { getText } from "../TextProperties.js";

export default function PlansScreen() {
  const plan_exercises = useAppData((data) => data.plan_exercises);
  const [chosen_day, setChosenDay] = useState(getWeekDay(new Date())); // opens on today
  const [is_adding, setIsAdding] = useState(false);
  const screen_ref = useRef(null);

  // The plan and the list share the same scroll: each one opens at the top
  useEffect(() => {
    screen_ref.current.closest(".screen").scrollTop = 0;
  }, [is_adding]);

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

  return (
    <div ref={screen_ref}>
      {is_adding ? (
        <ExerciseList
          title={getDayName(chosen_day)}
          chosen_ids={day_ids}
          onExerciseTap={onExerciseTap}
          onClose={() => setIsAdding(false)}
        />
      ) : (
        <>
          <DayPicker chosen_day={chosen_day} onDayTap={setChosenDay} />
          <p className="muted">
            {day_exercises.length === 0
              ? getText("plans.empty_day", getDayName(chosen_day))
              : getText("plans.works", getMuscleNames(day_muscles))}
          </p>
          {day_exercises.map((plan_exercise, index) => (
            <PlanExerciseCard
              key={plan_exercise.exerciseId}
              plan_exercise={plan_exercise}
              previous_exercise={day_exercises[index - 1]}
              next_exercise={day_exercises[index + 1]}
            />
          ))}
          <button className="primary" type="button" onClick={() => setIsAdding(true)}>
            {getText("plans.add")}
          </button>
        </>
      )}
    </div>
  );
}
