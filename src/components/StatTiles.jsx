// StatTiles.jsx: numbers side by side, each with its name above.
//   stats = [{ name: "Workouts", value: 3 }, ...]

export default function StatTiles({ stats }) {
  return (
    <dl className="stat_tiles">
      {stats.map((stat) => (
        <div key={stat.name}>
          <dt className="muted">{stat.name}</dt>
          <dd>{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}
