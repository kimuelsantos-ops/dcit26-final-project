import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { forgotPassword, resetPassword } from '../api/client.js';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [devCode, setDevCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await forgotPassword({ email });
      setNotice(res.message);
      if (res.resetCode) {
        setDevCode(res.resetCode);
        setCode(res.resetCode);
      }
      setStep('reset');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await resetPassword({ email, code, newPassword });
      navigate('/login', { replace: true, state: { message: res.message } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="auth-intro">
          <span className="auth-mark" aria-hidden="true">?</span>
          <p className="eyebrow">ACCOUNT RECOVERY</p>
          <h1>{step === 'request' ? 'Forgot password?' : 'Reset your password'}</h1>
          <p className="muted">
            {step === 'request'
              ? 'Enter your email address to receive a password reset code.'
              : 'Enter the reset code and choose a new password.'}
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        {notice && (
          <div className="alert alert-success" role="status">
            {notice}
            {devCode && (
              <div className="small">
                Demo reset code: <strong>{devCode}</strong>
              </div>
            )}
          </div>
        )}

        {step === 'request' ? (
          <form className="auth-form" onSubmit={handleRequest}>
            <div className="field">
              <label htmlFor="fp-email">Email address</label>
              <input
                id="fp-email"
                type="email"
                autoComplete="email"
                value={email}
                maxLength={254}
                required
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? 'Sending...' : 'Send reset code'}
            </button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleReset}>
            <div className="field">
              <label htmlFor="fp-code">Reset code</label>
              <input
                id="fp-code"
                value={code}
                required
                placeholder="e.g. A1B2C3"
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="fp-new-pw">New password</label>
              <input
                id="fp-new-pw"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                value={newPassword}
                required
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="fp-conf-pw">Confirm new password</label>
              <input
                id="fp-conf-pw"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                value={confirmPassword}
                required
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? 'Resetting...' : 'Reset password'}
            </button>
          </form>
        )}

        <p className="auth-switch">
          Remembered your password? <Link to="/login">Back to log in</Link>
        </p>
      </div>
    </section>
  );
}
