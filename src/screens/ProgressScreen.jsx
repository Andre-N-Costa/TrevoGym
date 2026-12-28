// ProgressScreen.jsx: the "Progress" screen. Charts and numbers of your workouts.
//
//   [ ExerciseProgress ]   one exercise: its chart, record and old workouts
//   [ WeekProgress ]       this week, and a bar for each of the last weeks

import ExerciseProgress from "../components/ExerciseProgress.jsx";
import ScreenFrame from "../components/ScreenFrame.jsx";
import WeekProgress from "../components/WeekProgress.jsx";
import { useAppData } from "../AppData.js";
import { getText } from "../TextProperties.js";

export default function ProgressScreen() {
  const workout_sets = useAppData((data) => data.workout_sets);

  return (
    <ScreenFrame title={getText("tab.progress")}>
      {workout_sets.length === 0 ? (
        <p className="card muted">{getText("progress.empty")}</p>
      ) : (
        <>
          <WeekProgress workout_sets={workout_sets} />
          <ExerciseProgress workout_sets={workout_sets} />
        </>
      )}
    </ScreenFrame>
  );
}
