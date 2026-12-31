// FriendProgress.jsx: the highlights of a friend, in place of the "Friends" screen. Only to
// see: nothing here changes data, and nothing is saved in your phone.
//
//   Bruno                          [ Close ]
//   Workouts by week   ||| chart |||
//   Biggest progress   Barbell Squat   50 → 60 kg   +20%
//   [ See the plan ]               opens FriendPlan.jsx

import { useEffect, useState } from "react";
import FriendPlan from "./FriendPlan.jsx";
import ProgressChart from "./ProgressChart.jsx";
import ScreenFrame from "./ScreenFrame.jsx";
import { getHighlights, getWeeks } from "../data/Calculations.js";
import useBackButton from "../hooks/UseBackButton.js";
import useDatabaseAction from "../hooks/UseDatabaseAction.js";
import useToday from "../hooks/UseToday.js";
import { getFriendData } from "../online/Friends.js";
import { formatNumber } from "../texts/TextFormat.js";
import { getText } from "../texts/TextProperties.js";

const week_count = 8;
const highlight_count = 3;

export default function FriendProgress({ friend, onClose }) {
  useBackButton(onClose);
  const [friend_data, setFriendData] = useState(null); // null = not here yet
  const [is_plan_open, setIsPlanOpen] = useState(false);
  const { run, message_key, is_busy } = useDatabaseAction();
  const friend_name = friend.username ?? getText("friends.no_username");

  useEffect(() => {
    run(async () => {
      const new_data = await getFriendData(friend.id);
      setFriendData(new_data);
      return new_data ? "" : "friends.not_friend";
    });
  }, []);

  if (is_plan_open) {
    return (
      <FriendPlan
        friend_name={friend_name}
        friend_data={friend_data}
        onClose={() => setIsPlanOpen(false)}
      />
    );
  }

  return (
    <ScreenFrame
      title={friend_name}
      subtitle={getText("tab.progress")}
      action={
        <button className="pill" type="button" onClick={onClose}>
          {getText("common.close")}
        </button>
      }
    >
      {is_busy && <p className="muted">{getText("friends.loading")}</p>}
      {message_key && <p role="status">{getText(message_key)}</p>}
      {friend_data && (
        <>
          <Highlights {...friend_data} />
          <button className="primary" type="button" onClick={() => setIsPlanOpen(true)}>
            {getText("friends.see_plan")}
          </button>
        </>
      )}
    </ScreenFrame>
  );
}

function Highlights({ workout_sets, own_exercises }) {
  const today = useToday();
  if (workout_sets.length === 0) {
    return <p className="card muted">{getText("friends.no_workouts")}</p>;
  }
  const weeks = getWeeks(workout_sets, today, week_count);
  const highlights = getHighlights(workout_sets, own_exercises).slice(0, highlight_count);

  return (
    <>
      <section className="card">
        <h2>{getText("progress.workouts_by_week")}</h2>
        <ProgressChart
          type="bar"
          points={weeks.map((week) => ({ date: week.monday, value: week.workouts }))}
          unit_key="progress.workouts_count"
          date_key="progress.week_of"
        />
      </section>
      <section className="card">
        <h2>{getText("friends.highlights")}</h2>
        {highlights.length === 0 && (
          <p className="muted">{getText("friends.no_highlights")}</p>
        )}
        {highlights.map(({ id, name, unit_key, first, last, percent }) => (
          <div className="row" key={id}>
            <div className="row_main">
              <strong>{name}</strong>
              <span className="muted">
                {formatNumber(first)} → {getText(unit_key, formatNumber(last))}
              </span>
            </div>
            <strong className="percent">+{percent}%</strong>
          </div>
        ))}
      </section>
    </>
  );
}
