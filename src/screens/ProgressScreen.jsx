// ProgressScreen.jsx: the "Progress" screen. Charts and numbers of your workouts.
//
//   [ WeekProgress ]       this week, and a bar for each of the last weeks
//   [ ExerciseProgress ]   one exercise: its chart, record and old workouts

import EmptyScreen from "../components/EmptyScreen.jsx";
import ExerciseProgress from "../components/ExerciseProgress.jsx";
import WeekProgress from "../components/WeekProgress.jsx";
import { useAppData } from "../AppData.js";

export default function ProgressScreen() {
  const workout_sets = useAppData((data) => data.workout_sets);
  if (workout_sets.length === 0) return <EmptyScreen message_key="progress.empty" />;

  return (
    <>
      <WeekProgress workout_sets={workout_sets} />
      <ExerciseProgress workout_sets={workout_sets} />
    </>
  );
}
