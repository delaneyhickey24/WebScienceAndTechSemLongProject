import { useEffect, useState } from 'react';
import { fetchCurrentUser, postJson } from './authApi.js';

export default function AuthStatus() {
  // undefined = checking session; null = signed out; object = signed in
  const [user, setUser] = useState(undefined);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchCurrentUser()
      .then(setUser)
      .catch(error => {
        setUser(null);
        setMessage(error.message);
      });
  }, []);

  // Let the post UI know whether to show its submission forms.
  useEffect(() => {
    if (user === undefined) return;

    window.dispatchEvent(
      new CustomEvent('auth-changed', { detail: { user } })
    );
  }, [user]);

  async function handleAuthSubmit(event, endpoint) {
    event.preventDefault();

    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));

    setBusy(true);
    setMessage('');

    try {
      const data = await postJson(endpoint, body);
      setUser(data.user);
      setMessage(endpoint === '/api/login' ? 'Signed in.' : 'Account created.');
      form.reset();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    setMessage('');

    try {
      await postJson('/api/logout', {});
      setUser(null);
      setMessage('You are logged out.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (user === undefined) {
    return <p aria-live="polite">Checking sign-in…</p>;
  }

  if (user) {
    return (
      <>
        <p id="auth-message" aria-live="polite">
          Signed in as {user.username}.
        </p>
        <button type="button" onClick={handleLogout} disabled={busy}>
          Log out
        </button>
        {message && <p aria-live="polite">{message}</p>}
      </>
    );
  }

  return (
    <>
      <p>Sign in or create an account to submit projects, opportunities, and discussions.</p>

      <form onSubmit={event => handleAuthSubmit(event, '/api/login')}>
        <h3>Sign in</h3>
        <label>
          Username or email
          <input name="username" autoComplete="username" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <button type="submit" disabled={busy}>Sign in</button>
      </form>

      <form onSubmit={event => handleAuthSubmit(event, '/api/register')}>
        <h3>Create an account</h3>
        <label>
          Username
          <input name="username" autoComplete="username" minLength="3" maxLength="40" required />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" maxLength="254" required />
        </label>
        <label>
          Password (at least 12 characters)
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength="12"
            required
          />
        </label>
        <button type="submit" disabled={busy}>Create account</button>
      </form>

      <p id="auth-message" aria-live="polite">{message}</p>
    </>
  );
}
