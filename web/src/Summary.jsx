// The four headline numbers, worked out from the data the page already has.
export default function Summary({ monitors, incidents }) {
  const up = monitors.filter((m) => m.history.at(-1)?.ok === 1).length;
  const average = (values) => {
    const known = values.filter((v) => v !== null);
    return known.length ? known.reduce((sum, v) => sum + v, 0) / known.length : null;
  };
  const uptime = average(monitors.map((m) => m.uptime));
  const response = average(monitors.map((m) => m.avg));

  const tiles = [
    ['Sites up', `${up} / ${monitors.length}`],
    ['Average uptime, 24 h', uptime === null ? '–' : `${uptime.toFixed(1)}%`],
    ['Average response, 24 h', response === null ? '–' : `${Math.round(response)} ms`],
    ['Open incidents', incidents.filter((i) => !i.ended_at).length],
  ];

  return (
    <div className="tiles">
      {tiles.map(([label, value]) => (
        <div className="tile" key={label}>
          <span className="muted">{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
