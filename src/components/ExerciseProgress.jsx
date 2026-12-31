// ExerciseProgress.jsx: your progress in one exercise.
//
//   [ Barbell Squat ]            which exercise (the last one you did, at first)
//   [ Heaviest weight ]          what to see (progress_metrics, in Calculations.js)
//   Record    Since the start    Workouts
//   ~~~ chart ~~~                one point for each workout
//   28/12/2026: 60 kg × 10 ...   the workouts, the newest first

import { useState } from "react";
import HistoryList from "./HistoryList.jsx";
import ProgressChart from "./ProgressChart.jsx";
import StatTiles from "./StatTiles.jsx";
import { getDoneExerciseIds, getExerciseWorkouts, getMetrics } from "../data/Calculations.js";
import { getExercise } from "../data/ExerciseSearch.js";
import { formatNumber, getSetsText } from "../texts/TextFormat.js";
import { getText } from "../texts/TextProperties.js";

export default function ExerciseProgress({ workout_sets }) {
  const [chosen_id, setChosenId] = useState(""); // "" = the last one you did
  const [chosen_metric, setChosenMetric] = useState("max_weight");

  const done_ids = getDoneExerciseIds(workout_sets).filter((id) => getExercise(id));
  if (done_ids.length === 0) return null;
  const exercise_id = done_ids.includes(chosen_id) ? chosen_id : done_ids[0];
  const workouts = getExerciseWorkouts(workout_sets, exercise_id);

  // Without weight (pull-ups) or in seconds (dead hang), some metrics say nothing
  const is_timed = Boolean(getExercise(exercise_id).isTimed);
  const has_weight = workouts.some(({ sets }) => sets.some((item) => item.weight > 0));
  const metrics = getMetrics(is_timed, has_weight);
  const metric = metrics.find((item) => item.name === chosen_metric) ?? metrics[0];

  const points = workouts.map(({ date, sets }) => ({ date, value: metric.getValue(sets) }));
  const change = points.at(-1).value - points[0].value;
  const getValueText = (value) => getText(metric.unit_key, formatNumber(value));

  return (
    <section className="card progress_card">
      <select
        className="title_menu"
        aria-label={getText("progress.exercise")}
        value={exercise_id}
        onChange={(change_event) => setChosenId(change_event.target.value)}
      >
        {done_ids.map((id) => (
          <option key={id} value={id}>
            {getExercise(id).name}
          </option>
        ))}
      </select>
      <select
        aria-label={getText("progress.metric")}
        value={metric.name}
        onChange={(change_event) => setChosenMetric(change_event.target.value)}
      >
        {metrics.map(({ name }) => (
          <option key={name} value={name}>
            {getText(`progress.${name}`)}
          </option>
        ))}
      </select>

      <StatTiles
        is_first_big
        stats={[
          {
            name: getText("progress.best"),
            value: getValueText(Math.max(...points.map((point) => point.value))),
          },
          {
            name: getText("progress.change"),
            value: (change > 0 ? "+" : "") + getValueText(change),
          },
          { name: getText("progress.workouts"), value: points.length },
        ]}
      />
      {points.length > 1 ? (
        <ProgressChart type="line" points={points} unit_key={metric.unit_key} />
      ) : (
        <p className="muted">{getText("progress.one_workout")}</p>
      )}

      {/* key: another exercise starts again with the first 10 */}
      <HistoryList
        key={exercise_id}
        title={getText("progress.history")}
        rows={workouts.map(({ date, sets }) => ({
          date,
          text: getSetsText(sets, is_timed),
        }))}
      />
    </section>
  );
}
