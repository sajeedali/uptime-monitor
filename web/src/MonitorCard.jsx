import ResponseChart from './ResponseChart.jsx';

const ms = (value) => (value === null ? '–' : `${Math.round(value)} ms`);

export default function MonitorCard({ monitor, onRemove }) {
  const latest = monitor.history.at(-1);
  const state = !latest ? 'waiting' : latest.ok ? 'up' : 'down';

  const stats = [
    ['Uptime 24 h', monitor.uptime === null ? '–' : `${monitor.uptime.toFixed(1)}%`],
    ['Average', ms(monitor.avg)],
    ['Fastest', ms(monitor.fastest)],
    ['Slowest', ms(monitor.slowest)],
  ];

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>{monitor.name}</h2>
          <p className="muted">{monitor.host}</p>
        </div>
        <span className={`badge ${state}`}>{state}</span>
      </div>

      <dl className="stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <ResponseChart history={monitor.history} />

      {/* One block per check: green is up, red is down. */}
      <div className="history" role="img" aria-label={`Last ${monitor.history.length} checks`}>
        {monitor.history.map((check) => (
          <span
            key={check.checked_at}
            className={check.ok ? 'up' : 'down'}
            title={`${new Date(check.checked_at).toLocaleString()}: ${check.error ?? `HTTP ${check.status}`}`}
          />
        ))}
      </div>

      <div className="card-foot">
        <span className="muted">
          {latest
            ? `Last check ${new Date(latest.checked_at).toLocaleTimeString()} · ${latest.status ? `HTTP ${latest.status}` : latest.error} · ${monitor.checks} checks in 24 h`
            : 'Not checked yet'}
        </span>
        {onRemove && <button className="link" onClick={() => onRemove(monitor)}>Remove</button>}
      </div>
    </section>
  );
}
