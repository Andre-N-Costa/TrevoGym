// ProgressChart.jsx: a chart of values over time, drawn by Recharts
// (https://recharts.github.io). Touch it to see the value of each point.
//
//   type       "line" (weights: starts near the lowest value) or "bar" (counts: from 0)
//   points     [{ date: "2026-12-28", value: 60 }], the oldest first
//   unit_key   the text for a value: "progress.kg" -> "60 kg"
//   date_key   the text for a date, when it is not only the date: "Week of {0}"

import { Area, Bar, CartesianGrid, ComposedChart, Tooltip, XAxis, YAxis } from "recharts";
import { formatNumber, getDateKey, getFullDateText, readDateKey } from "../texts/TextFormat.js";
import { getText } from "../texts/TextProperties.js";

const point_style = {
  fill: "var(--accent)",
  fillOpacity: 1,
  stroke: "var(--card)",
  strokeWidth: 2,
};

export default function ProgressChart({ type, points, unit_key, date_key }) {
  // As a time, two workouts a month apart are further away than two in a week
  const chart_points = points.map((point, index) => ({
    ...point,
    time: readDateKey(point.date).getTime(),
    // The colour of its bar: the last one stands out
    ...(type === "bar" && {
      fill: index === points.length - 1 ? "var(--accent)" : "var(--accent-soft)",
    }),
  }));
  const first_time = chart_points[0].time;
  const last_time = chart_points.at(-1).time;

  return (
    <ComposedChart
      className="chart"
      responsive
      data={chart_points}
      margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
    >
      <CartesianGrid vertical={false} stroke="var(--line)" />
      <XAxis
        dataKey="time"
        type="number"
        scale="time"
        domain={[first_time, last_time]}
        ticks={[first_time, last_time]}
        interval={0}
        padding={type === "bar" ? { left: 20, right: 20 } : { left: 8, right: 8 }}
        tick={<DateTick last_time={last_time} />}
        tickLine={false}
        stroke="var(--line)"
      />
      <YAxis
        width="auto"
        domain={type === "bar" ? [0, "auto"] : ["auto", "auto"]}
        allowDecimals={type === "line"}
        tickCount={4}
        tickFormatter={formatNumber}
        tick={{ fill: "var(--muted)", fontSize: 12 }}
        tickLine={false}
        axisLine={false}
      />
      <Tooltip
        isAnimationActive={false}
        content={<ChartTooltip unit_key={unit_key} date_key={date_key} />}
      />
      {type === "bar" ? (
        <Bar
          dataKey="value"
          maxBarSize={28}
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
        />
      ) : (
        <Area
          dataKey="value"
          type="linear"
          stroke="var(--accent)"
          strokeWidth={3}
          fill="var(--accent)"
          fillOpacity={0.14}
          dot={points.length <= 20 && { ...point_style, r: 4 }}
          activeDot={{ ...point_style, r: 6 }}
          isAnimationActive={false}
        />
      )}
    </ComposedChart>
  );
}

// The first date starts at its point and the last one ends there, so none is cut
function DateTick({ x, y, payload, last_time }) {
  return (
    <text
      x={x}
      y={y}
      dy={12}
      textAnchor={payload.value === last_time ? "end" : "start"}
      fill="var(--muted)"
      fontSize={12}
    >
      {getFullDateText(getDateKey(new Date(payload.value)))}
    </text>
  );
}

function ChartTooltip({ active, payload, unit_key, date_key }) {
  if (!active || !payload?.length) return null;
  const { date, value } = payload[0].payload;
  const date_text = getFullDateText(date);
  return (
    <div className="chart_tooltip">
      <strong>{getText(unit_key, formatNumber(value))}</strong>
      <span className="muted">{date_key ? getText(date_key, date_text) : date_text}</span>
    </div>
  );
}
