const WIDTH = 300;
const HEIGHT = 80;

// Response time of the successful checks, oldest on the left. Failed checks leave a gap.
export default function ResponseChart({ history }) {
  const slowest = Math.max(...history.filter((c) => c.ok).map((c) => c.ms), 1);
  const step = WIDTH / Math.max(history.length - 1, 1);
  const y = (ms) => HEIGHT - (ms / slowest) * (HEIGHT - 8);

  // Split the line wherever a check failed.
  const lines = [[]];
  history.forEach((check, i) => {
    if (check.ok) lines.at(-1).push(`${i * step},${y(check.ms)}`);
    else lines.push([]);
  });

  return (
    <>
      <p className="muted">Response time, peak {history.some((c) => c.ok) ? `${slowest} ms` : '–'}</p>
      <svg className="chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" role="img" aria-label="Response time chart">
        <line x1="0" x2={WIDTH} y1={HEIGHT} y2={HEIGHT} />
        {lines.map((points, i) =>
          // A single point is drawn as a short flat line so it stays visible.
          points.length ? <polyline key={i} points={points.length > 1 ? points.join(' ') : `${points[0]} ${points[0]}`} strokeLinecap="round" /> : null,
        )}
        {/* Invisible columns that show the exact value on hover. */}
        {history.map((check, i) => (
          <rect key={check.checked_at} x={i * step - step / 2} y="0" width={step} height={HEIGHT}>
            <title>{`${new Date(check.checked_at).toLocaleString()}: ${check.error ?? `${check.ms} ms`}`}</title>
          </rect>
        ))}
      </svg>
    </>
  );
}
