import { useState } from 'react';
import { api } from './api.js';

export default function Admin({ loggedIn, setLoggedIn, onChange, max }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Shared by both forms: send the fields, show any error, clear the form on success.
  async function submit(event, path, after) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    try {
      await api(path, 'POST', Object.fromEntries(new FormData(form)));
      form.reset();
      after();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  async function logout() {
    await api('logout', 'POST');
    setLoggedIn(false);
  }

  return (
    <section className="card">
      <h2>{loggedIn ? 'Add a monitor' : 'Admin'}</h2>
      {loggedIn ? (
        <form onSubmit={(e) => submit(e, 'monitors', onChange)}>
          <label>Name<input name="name" maxLength="60" required /></label>
          <label>URL<input name="url" type="url" placeholder="https://example.com" required /></label>
          <button disabled={busy}>{busy ? 'Checking…' : 'Add'}</button>
        </form>
      ) : (
        <form onSubmit={(e) => submit(e, 'login', () => setLoggedIn(true))}>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
          <button disabled={busy}>Log in</button>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {loggedIn && (
        <p className="muted">
          Up to {max} monitors. <button className="link" onClick={logout}>Log out</button>
        </p>
      )}
    </section>
  );
}
