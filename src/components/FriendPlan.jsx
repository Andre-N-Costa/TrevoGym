// FriendPlan.jsx: the weekly plan of a friend, in place of FriendProgress.jsx. You can copy
// one day, or the whole week, to your plan. The plan of the friend never changes.
//
//   Bruno                         [ Close ]
//   Mon Tue Wed Thu Fri Sat Sun             a dot in the days with exercises
//   Barbell Squat                   3 × 10
//   [ Copy Monday to my plan ]
//   [ Copy the whole week ]

import { useState } from "react";
import DayPicker from "./DayPicker.jsx";
import ScreenFrame from "./ScreenFrame.jsx";
import { copyPlanDays, useAppData } from "../data/AppData.js";
import { getDayExercises } from "../data/Calculations.js";
import { getExercise } from "../data/ExerciseSearch.js";
import useBackButton from "../hooks/UseBackButton.js";
import { getDayName, getMuscleNames, getWeekDay, week_days } from "../texts/TextFormat.js";
import { getText } from "../texts/TextProperties.js";

export default function FriendPlan({ friend_name, friend_data, onClose }) {
  useBackButton(onClose);
  const my_plan = useAppData((data) => data.plan_exercises);
  const [chosen_day, setChosenDay] = useState(getWeekDay(new Date())); // opens on today
  const [is_copied, setIsCopied] = useState(false); // true = shows that it is done

  const { plan_exercises: friend_plan, own_exercises: friend_exercises } = friend_data;
  const getFriendDay = (day) => getDayExercises(friend_plan, day, friend_exercises);
  const day_exercises = getFriendDay(chosen_day);
  const day_name = getDayName(chosen_day);

  function onDayTap(day) {
    setChosenDay(day);
    setIsCopied(false);
  }

  // Only asks when you lose something: exercises of yours in those days
  function onCopy(days, question) {
    const has_exercises = my_plan.some((item) => days.includes(item.day));
    if (has_exercises && !window.confirm(question)) return;
    copyPlanDays(days, days.flatMap(getFriendDay), friend_exercises);
    setIsCopied(true);
  }

  return (
    <ScreenFrame
      title={friend_name}
      subtitle={getText("friends.plan")}
      action={
        <button className="pill" type="button" onClick={onClose}>
          {getText("common.close")}
        </button>
      }
    >
      <DayPicker chosen_day={chosen_day} onDayTap={onDayTap} friend_plan={friend_plan} />
      {day_exercises.length === 0 ? (
        <p className="card muted">{getText("plans.empty_day", day_name)}</p>
      ) : (
        <ul className="card list">
          {day_exercises.map((plan_exercise) => (
            <ExerciseLine
              key={plan_exercise.exerciseId}
              plan_exercise={plan_exercise}
              friend_exercises={friend_exercises}
            />
          ))}
        </ul>
      )}
      {day_exercises.length > 0 && (
        <button
          className="primary"
          type="button"
          onClick={() =>
            onCopy([chosen_day], getText("friends.copy_day_confirm", day_name, friend_name))
          }
        >
          {getText("friends.copy_day", day_name)}
        </button>
      )}
      {friend_plan.length > 0 && (
        <button
          className="secondary"
          type="button"
          onClick={() => onCopy(week_days, getText("friends.copy_week_confirm", friend_name))}
        >
          {getText("friends.copy_week")}
        </button>
      )}
      {is_copied && <p role="status">{getText("friends.copied")}</p>}
    </ScreenFrame>
  );
}

function ExerciseLine({ plan_exercise, friend_exercises }) {
  const { exerciseId, sets, reps } = plan_exercise;
  const { name, primaryMuscles, isTimed } = getExercise(exerciseId, friend_exercises);

  return (
    <li className="row">
      <div className="row_main">
        <strong>{name}</strong>
        <span className="muted">{getMuscleNames(primaryMuscles)}</span>
      </div>
      <strong>{getText(isTimed ? "plans.timed_amount" : "plans.amount", sets, reps)}</strong>
    </li>
  );
}
