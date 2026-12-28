// StatTiles.jsx: numbers side by side, each with its name above.
//   stats = [{ name: "Workouts", value: 3 }, ...]
//   is_first_big = the first one in big letters

export default function StatTiles({ stats, is_first_big = false }) {
  return (
    <dl className={is_first_big ? "stat_tiles first_big" : "stat_tiles"}>
      {stats.map((stat) => (
        <div key={stat.name}>
          <dt className="muted">{stat.name}</dt>
          <dd>{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}
