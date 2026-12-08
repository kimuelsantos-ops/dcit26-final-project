import { useState } from 'react';
import {
  changePassword,
  deleteAccount,
  exportMyData,
  getSessions,
  revokeOtherSessions,
} from '../api/client.js';
import { ACCENT_COLORS, loadPreferences, savePreferences } from '../utils/preferences.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function Settings({ onSignedOut }) {
  const [prefs, setPrefs] = useState(() => loadPreferences());
  const [activePanel, setActivePanel] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);

  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);

  const [bugReport, setBugReport] = useState({ title: '', details: '' });
  const [deleteOpen, setDeleteOpen] = useState(false);

  const updatePref = (patch) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePreferences(next);
  };

  const togglePanel = async (panel) => {
    setError('');
    setNotice('');
    if (activePanel === panel) {
      setActivePanel('');
      return;
    }
    setActivePanel(panel);
    if (panel === 'activity' || panel === 'sessions') {
      setSessionsLoading(true);
      try {
        setSessions(await getSessions());
      } catch (err) {
        setError(err.message);
      } finally {
        setSessionsLoading(false);
      }
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (passwords.newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setNotice(res.message || 'Password updated.');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setActivePanel('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeOthers = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await revokeOtherSessions();
      setNotice(`Signed out ${res.revokedCount} other session(s).`);
      setSessions(await getSessions());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadData = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `taskify-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice('Your Taskify data export has been downloaded.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setBusy(true);
    setError('');
    try {
      await deleteAccount();
      onSignedOut();
    } catch (err) {
      setError(err.message);
      setDeleteOpen(false);
      setBusy(false);
    }
  };

  const handleBugSubmit = (e) => {
    e.preventDefault();
    if (!bugReport.title.trim()) {
      setError('Please enter a short summary of the bug.');
      return;
    }
    setError('');
    setNotice('Thank you! Your bug report has been recorded.');
    setBugReport({ title: '', details: '' });
    setActivePanel('');
  };

  return (
    <section className="settings-page">
      <header>
        <h1>Settings</h1>
        <p className="muted">Customize your Taskify experience.</p>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="alert alert-success" role="status">
          {notice}
        </div>
      )}

      {/* General */}
      <section className="settings-card" aria-label="General settings">
        <div className="settings-card-head">
          <span className="settings-card-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" />
              <line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" />
              <line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" />
              <line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" />
              <line x1="17" y1="16" x2="23" y2="16" />
            </svg>
          </span>
          <h2>General</h2>
        </div>

        <div className="settings-row">
          <div className="settings-row-copy">
            <strong>Language</strong>
            <span className="muted small">Choose your preferred language</span>
          </div>
          <button
            type="button"
            className="settings-pill-btn"
            onClick={() => updatePref({ language: 'English' })}
          >
            {prefs.language}
          </button>
        </div>

        <div className="settings-row">
          <div className="settings-row-copy">
            <strong>Time Format</strong>
            <span className="muted small">Choose how time is displayed</span>
          </div>
          <button
            type="button"
            className="settings-pill-btn"
            onClick={() => updatePref({ timeFormat: prefs.timeFormat === '12-hour' ? '24-hour' : '12-hour' })}
          >
            {prefs.timeFormat}
          </button>
        </div>
      </section>

      {/* Appearance */}
      <section className="settings-card" aria-label="Appearance settings">
        <div className="settings-card-head">
          <span className="settings-card-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" /><circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
              <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" /><circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
              <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2Z" />
            </svg>
          </span>
          <h2>Appearance</h2>
        </div>

        <div className="settings-block">
          <strong>Theme</strong>
          <div className="theme-pills" role="radiogroup" aria-label="Theme">
            {[
              { id: 'light', label: 'Light' },
              { id: 'dark', label: 'Dark' },
              { id: 'system', label: 'System' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={prefs.theme === t.id}
                className={`theme-pill ${prefs.theme === t.id ? 'active' : ''}`}
                onClick={() => updatePref({ theme: t.id })}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-block">
          <strong>Accent Color</strong>
          <div className="accent-dots" role="radiogroup" aria-label="Accent color">
            {ACCENT_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={prefs.accent === c.id}
                aria-label={c.label}
                title={c.label}
                className={`accent-dot ${prefs.accent === c.id ? 'active' : ''}`}
                style={{ backgroundColor: c.value }}
                onClick={() => updatePref({ accent: c.id })}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & Security */}
      <section className="settings-card" aria-label="Privacy and Security">
        <div className="settings-card-head">
          <span className="settings-card-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <h2>Privacy &amp; Security</h2>
        </div>

        <div className="settings-nav-list">
          <button type="button" className="settings-nav-item" onClick={() => togglePanel('password')}>
            <span>Change Password</span>
            <span className="settings-chevron">&rsaquo;</span>
          </button>
          <button type="button" className="settings-nav-item" onClick={() => togglePanel('activity')}>
            <span>Login Activity</span>
            <span className="settings-chevron">&rsaquo;</span>
          </button>
          <button type="button" className="settings-nav-item" onClick={() => togglePanel('sessions')}>
            <span>Manage Sessions</span>
            <span className="settings-chevron">&rsaquo;</span>
          </button>
          <button type="button" className="settings-nav-item" onClick={handleDownloadData} disabled={busy}>
            <span>Download My Data</span>
            <span className="settings-chevron">&rsaquo;</span>
          </button>
          <button type="button" className="settings-nav-item danger" onClick={() => setDeleteOpen(true)}>
            <span>Delete Account</span>
            <span className="settings-chevron">&rsaquo;</span>
          </button>
        </div>

        {activePanel === 'password' && (
          <form className="settings-panel-box" onSubmit={handlePasswordSubmit}>
            <div className="field">
              <label htmlFor="s-curr-pw">Current password</label>
              <input
                id="s-curr-pw"
                type="password"
                value={passwords.currentPassword}
                required
                onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
              />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="s-new-pw">New password</label>
                <input
                  id="s-new-pw"
                  type="password"
                  minLength={8}
                  value={passwords.newPassword}
                  required
                  onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="s-conf-pw">Confirm new password</label>
                <input
                  id="s-conf-pw"
                  type="password"
                  minLength={8}
                  value={passwords.confirmPassword}
                  required
                  onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setActivePanel('')}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                {busy ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}

        {(activePanel === 'activity' || activePanel === 'sessions') && (
          <div className="settings-panel-box">
            <strong>{activePanel === 'activity' ? 'Recent Login Activity' : 'Active Sessions'}</strong>
            {sessionsLoading ? (
              <p className="muted small">Loading sessions...</p>
            ) : (
              <ul className="session-list">
                {sessions.map((s) => (
                  <li key={s.id} className="session-item">
                    <span className="small">
                      {s.current ? 'Current browser session' : 'Active session'}
                    </span>
                    <span className="muted small">
                      Expires {new Date(s.expiresAt).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {activePanel === 'sessions' && sessions.length > 1 && (
              <button type="button" className="btn btn-outline btn-sm" onClick={handleRevokeOthers} disabled={busy}>
                Sign out other sessions
              </button>
            )}
          </div>
        )}
      </section>

      {/* Help & Support */}
      <section className="settings-card" aria-label="Help and Support">
        <div className="settings-card-head">
          <span className="settings-card-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </span>
          <h2>Help &amp; Support</h2>
        </div>

        <div className="settings-nav-list">
          <button type="button" className="settings-nav-item" onClick={() => togglePanel('help')}>
            <span>Help Center</span>
            <span className="settings-chevron">&rsaquo;</span>
          </button>
          <button type="button" className="settings-nav-item" onClick={() => togglePanel('faqs')}>
            <span>FAQs</span>
            <span className="settings-chevron">&rsaquo;</span>
          </button>
          <button type="button" className="settings-nav-item" onClick={() => togglePanel('bug')}>
            <span>Report a Bug</span>
            <span className="settings-chevron">&rsaquo;</span>
          </button>
          <button type="button" className="settings-nav-item" onClick={() => togglePanel('about')}>
            <span>About Taskify</span>
            <span className="settings-chevron">&rsaquo;</span>
          </button>
        </div>

        {activePanel === 'help' && (
          <div className="settings-panel-box">
            <strong>Help Center</strong>
            <p className="muted small">
              Use the Dashboard to track active tasks and daily habits. Completed items move automatically to
              Accomplished, while your XP, streaks, and badges update on your Profile.
            </p>
          </div>
        )}

        {activePanel === 'faqs' && (
          <div className="settings-panel-box">
            <strong>Frequently Asked Questions</strong>
            <p className="muted small">
              <strong>How is XP calculated?</strong> Easy items award +15 XP, Moderate +25 XP, and Hard +40 XP, plus
              +10 XP per day in your active streak.
            </p>
            <p className="muted small">
              <strong>Where do completed items go?</strong> Finished tasks and checked-off habits move to the
              Accomplished page in the menu.
            </p>
          </div>
        )}

        {activePanel === 'bug' && (
          <form className="settings-panel-box" onSubmit={handleBugSubmit}>
            <div className="field">
              <label htmlFor="bug-title">Issue summary</label>
              <input
                id="bug-title"
                value={bugReport.title}
                placeholder="e.g. Button alignment on mobile"
                onChange={(e) => setBugReport((b) => ({ ...b, title: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="bug-details">Details (optional)</label>
              <textarea
                id="bug-details"
                rows={2}
                value={bugReport.details}
                placeholder="Steps to reproduce..."
                onChange={(e) => setBugReport((b) => ({ ...b, details: e.target.value }))}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">
              Submit Report
            </button>
          </form>
        )}

        {activePanel === 'about' && (
          <div className="settings-panel-box">
            <strong>Taskify v1.0.0</strong>
            <p className="muted small">
              DCIT 26 Final Project &middot; BSIT 3-5 &middot; Built with React, Express, and MongoDB.
            </p>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete your account?"
        message="This permanently deletes your profile, tasks, habits, categories, and habit logs. This cannot be undone."
        confirmLabel="Delete Account"
        busy={busy}
        onConfirm={handleDeleteAccount}
        onCancel={() => setDeleteOpen(false)}
      />
    </section>
  );
}
