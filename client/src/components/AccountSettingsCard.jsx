import { useState } from 'react';
import { Link } from 'react-router-dom';
import { changePassword, logOut } from '../api/client.js';

/** Account settings section for password updates, starter setup, and sign out. */
export default function AccountSettingsCard({ onSignedOut }) {
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (passwords.newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSaving(true);
    try {
      const res = await changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setMessage(res.message || 'Password updated.');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    setError('');
    try {
      await logOut();
      onSignedOut();
    } catch (err) {
      setError(err.message);
      setSigningOut(false);
    }
  };

  return (
    <section className="profile-section" aria-label="Account settings">
      <div className="section-head">
        <div>
          <h2>Account Settings</h2>
          <p className="muted small">Manage security, starter items, and session preferences.</p>
        </div>
      </div>

      <form className="settings-form" onSubmit={handlePasswordSubmit}>
        <h3>Change Password</h3>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        {message && (
          <div className="alert alert-success" role="status">
            {message}
          </div>
        )}
        <div className="field-row">
          <div className="field">
            <label htmlFor="current-password">Current password</label>
            <input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={passwords.currentPassword}
              required
              onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="new-password">New password</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={passwords.newPassword}
              required
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="confirm-password">Confirm new password</label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            value={passwords.confirmPassword}
            required
            onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
          />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>

      <div className="settings-footer-row">
        <div>
          <strong>Starter Habits &amp; Tasks</strong>
          <p className="muted small">Pick more default habits or tasks from the bubble selector anytime.</p>
        </div>
        <div className="settings-footer-actions">
          <Link to="/onboarding" className="btn btn-outline btn-sm">
            Browse Starter Bubbles
          </Link>
          <button type="button" className="btn btn-danger btn-sm" onClick={handleSignOut} disabled={signingOut}>
            {signingOut ? 'Signing out...' : 'Sign out'}
          </button>
        </div>
      </div>
    </section>
  );
}
