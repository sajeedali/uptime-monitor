function duration(from, to) {
  const minutes = Math.round((to - from) / 60_000);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export default function Incidents({ incidents }) {
  return (
    <section>
      <h2>Incidents</h2>
      {incidents.length === 0 && <p className="muted">No incidents recorded.</p>}
      <ul className="incidents">
        {incidents.map((i) => (
          <li key={i.id}>
            <strong>{i.name}</strong>: {i.reason}
            <br />
            <span className="muted">
              {new Date(i.started_at).toLocaleString()} ·{' '}
              {i.ended_at ? `resolved after ${duration(i.started_at, i.ended_at)}` : 'still open'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
