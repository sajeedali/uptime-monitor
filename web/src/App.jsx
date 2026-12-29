import { useCallback, useEffect, useState } from 'react';
import Admin from './Admin.jsx';
import { api } from './api.js';
import Incidents from './Incidents.jsx';
import MonitorCard from './MonitorCard.jsx';

export default function App() {
  const [data, setData] = useState(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setData(await api('status'));
      setError('');
    } catch {
      setError('Could not load the status.');
    }
  }, []);

  useEffect(() => {
    refresh();
    api('session').then((s) => setLoggedIn(s.loggedIn)).catch(() => {});
    const timer = setInterval(refresh, 30_000);
    return () => clearInterval(timer);
  }, [refresh]);

  async function remove(monitor) {
    if (!window.confirm(`Remove ${monitor.name} and its history?`)) return;
    try {
      await api(`monitors/${monitor.id}`, 'DELETE');
    } catch (err) {
      setError(err.message);
    }
    refresh();
  }

  const down = data?.monitors.filter((m) => m.history.at(-1)?.ok === 0).length ?? 0;

  return (
    <main>
      <h1>Uptime monitor</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {data && data.monitors.length > 0 && (
        <p className={down ? 'banner down' : 'banner up'}>
          {down ? `${down} of ${data.monitors.length} sites down` : 'No sites are down'}
        </p>
      )}

      {data?.monitors.length === 0 && <p>No monitors yet. Log in to add one.</p>}
      {data?.monitors.map((monitor) => (
        <MonitorCard key={monitor.id} monitor={monitor} onRemove={loggedIn ? remove : null} />
      ))}

      {data && <Incidents incidents={data.incidents} />}
      <Admin loggedIn={loggedIn} setLoggedIn={setLoggedIn} onChange={refresh} max={data?.maxMonitors} />
    </main>
  );
}
