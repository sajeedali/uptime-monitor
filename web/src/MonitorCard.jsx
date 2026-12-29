export default function MonitorCard({ monitor, onRemove }) {
  const latest = monitor.history.at(-1);
  const state = !latest ? 'waiting' : latest.ok ? 'up' : 'down';
  // Only successful checks set the scale, so one timeout does not flatten all the other bars.
  const slowest = Math.max(...monitor.history.filter((c) => c.ok).map((c) => c.ms), 1);

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>{monitor.name}</h2>
          <p className="muted">{monitor.host}</p>
        </div>
        <span className={`badge ${state}`}>{state}</span>
      </div>

      {/* One bar per check: height is response time, colour is up or down. */}
      <div className="history" role="img" aria-label={`Last ${monitor.history.length} checks`}>
        {monitor.history.map((check) => (
          <span
            key={check.checked_at}
            className={check.ok ? 'up' : 'down'}
            style={{ height: check.ok ? `${20 + (80 * check.ms) / slowest}%` : '100%' }}
            title={`${new Date(check.checked_at).toLocaleString()}: ${check.error ?? `${check.ms} ms`}`}
          />
        ))}
      </div>

      <div className="card-foot">
        <span className="muted">
          {latest && (latest.ok ? `${latest.ms} ms` : latest.error)}
          {monitor.uptime !== null && ` · ${monitor.uptime.toFixed(1)}% up in 24 h`}
        </span>
        {onRemove && <button className="link" onClick={() => onRemove(monitor)}>Remove</button>}
      </div>
    </section>
  );
}
