function duration(from, to) {
  const minutes = Math.round((to - from) / 60_000);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export default function Incidents({ incidents }) {
  return (
    <section className="card">
      <h2>Incidents</h2>
      {incidents.length === 0 ? (
        <p className="muted">No incidents recorded.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Site</th><th>Reason</th><th>Started</th><th>Duration</th></tr>
            </thead>
            <tbody>
              {incidents.map((i) => (
                <tr key={i.id}>
                  <td>{i.name}</td>
                  <td>{i.reason}</td>
                  <td>{new Date(i.started_at).toLocaleString()}</td>
                  <td>{i.ended_at ? duration(i.started_at, i.ended_at) : <strong className="error">Open</strong>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
