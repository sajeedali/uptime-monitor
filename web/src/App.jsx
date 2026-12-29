import { useCallback, useEffect, useState } from 'react';
import Admin from './Admin.jsx';
import { api } from './api.js';
import Incidents from './Incidents.jsx';
import MonitorCard from './MonitorCard.jsx';
import Summary from './Summary.jsx';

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

  const monitors = data?.monitors ?? [];
  const down = monitors.filter((m) => m.history.at(-1)?.ok === 0).length;

  return (
    <main>
      <header className="top">
        <h1>Uptime monitor</h1>
        {monitors.length > 0 && (
          <p className={down ? 'pill down' : 'pill up'}>
            {down ? `${down} of ${monitors.length} sites down` : 'No sites are down'}
          </p>
        )}
      </header>
      {error && <p className="error" role="alert">{error}</p>}

      {data && <Summary monitors={monitors} incidents={data.incidents} />}

      {data && monitors.length === 0 && <p>No monitors yet. Log in to add one.</p>}
      <div className="grid">
        {monitors.map((monitor) => (
          <MonitorCard key={monitor.id} monitor={monitor} onRemove={loggedIn ? remove : null} />
        ))}
      </div>

      <div className="lower">
        {data && <Incidents incidents={data.incidents} />}
        <Admin loggedIn={loggedIn} setLoggedIn={setLoggedIn} onChange={refresh} max={data?.maxMonitors} />
      </div>
    </main>
  );
}
