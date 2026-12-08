import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { logIn, signUp } from '../api/client.js';

export default function AuthPage({ mode, onAuthenticated }) {
  const isSignup = mode === 'signup';
  const location = useLocation();
  const flash = location.state?.message;
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = isSignup ? await signUp(form) : await logIn(form);
      onAuthenticated(result.user, location.state?.from?.pathname || '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="auth-intro">
          <span className="auth-mark" aria-hidden="true">✓</span>
          <p className="eyebrow">YOUR DAY, IN FOCUS</p>
          <h1>{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="muted">
            {isSignup ? 'Build a routine that works for you.' : 'Log in to pick up where you left off.'}
          </p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {flash && <div className="alert alert-success" role="status">{flash}</div>}
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {isSignup && (
            <div className="field">
              <label htmlFor="auth-name">Name</label>
              <input
                id="auth-name"
                autoComplete="name"
                value={form.name}
                minLength={2}
                maxLength={60}
                required
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </div>
          )}
          <div className="field">
            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={form.email}
              maxLength={254}
              required
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </div>
          <div className="field">
            <div className="field-head-row">
              <label htmlFor="auth-password">Password</label>
              {!isSignup && (
                <Link to="/forgot-password" className="auth-forgot-link">
                  Forgot password?
                </Link>
              )}
            </div>
            <input
              id="auth-password"
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={form.password}
              minLength={8}
              maxLength={128}
              required
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
            {isSignup && <span className="field-hint">Use at least 8 characters.</span>}
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Please wait...' : isSignup ? 'Create account' : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">
          {isSignup ? 'Already have an account?' : 'New to Taskify?'}{' '}
          <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Log in' : 'Create an account'}</Link>
        </p>
      </div>
      <p className="auth-note">A little progress, every day.</p>
    </section>
  );
}
