// WeekProgress.jsx: how much you trained this week and in the other weeks.
//
//   Workouts   Sets   Volume      this week
//   [ Last 8 weeks ]              or all of them, since your first workout
//   ||| chart |||                 one bar for each week
//   21/12/2026: Workouts: 3 ...   the numbers of each week (only with all of them)

import { useState } from "react";
import HistoryList from "./HistoryList.jsx";
import ProgressChart from "./ProgressChart.jsx";
import StatTiles from "./StatTiles.jsx";
import { countWeeks, getWeeks } from "../data/Calculations.js";
import useToday from "../hooks/UseToday.js";
import { formatNumber } from "../texts/TextFormat.js";
import { getText } from "../texts/TextProperties.js";

const last_weeks_count = 8;

export default function WeekProgress({ workout_sets }) {
  const today = useToday();
  const [shows_all, setShowsAll] = useState(false);

  const all_weeks_count = Math.max(countWeeks(workout_sets, today), last_weeks_count);
  const week_count = shows_all ? all_weeks_count : last_weeks_count;
  const weeks = getWeeks(workout_sets, today, week_count);
  const this_week = weeks.at(-1);

  return (
    <section className="card progress_card">
      <h2>{getText("progress.this_week")}</h2>
      <StatTiles
        stats={[
          { name: getText("progress.workouts"), value: this_week.workouts },
          { name: getText("progress.sets"), value: this_week.sets },
          {
            name: getText("progress.volume"),
            value: getText("progress.kg", formatNumber(this_week.volume)),
          },
        ]}
      />

      <h3>{getText("progress.workouts_by_week")}</h3>
      <select
        aria-label={getText("progress.which_weeks")}
        value={shows_all ? "all" : "last"}
        onChange={(change_event) => setShowsAll(change_event.target.value === "all")}
      >
        <option value="last">{getText("progress.last_weeks", last_weeks_count)}</option>
        <option value="all">{getText("progress.all_weeks")}</option>
      </select>
      <ProgressChart
        type="bar"
        points={weeks.map((week) => ({ date: week.monday, value: week.workouts }))}
        unit_key="progress.workouts_count"
        date_key="progress.week_of"
      />
      {shows_all && (
        <HistoryList
          title={getText("progress.trained_weeks")}
          rows={weeks
            .filter((week) => week.workouts > 0)
            .map(({ monday, workouts, sets, volume }) => ({
              date: monday,
              text: getText("progress.week_stats", workouts, sets, formatNumber(volume)),
            }))}
        />
      )}
    </section>
  );
}
