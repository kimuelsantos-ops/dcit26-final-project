import { useEffect, useState } from 'react';
import { getSummary, updateCurrentUser } from '../api/client.js';
import { EXPERIENCE_LEVELS } from '../utils/constants.js';
import { formatDay, todayString } from '../utils/date.js';
import AvatarPickerModal from '../components/AvatarPickerModal.jsx';
import AchievementCollection from '../components/AchievementCollection.jsx';
import PersonalInterestsCard from '../components/PersonalInterestsCard.jsx';
import AccountSettingsCard from '../components/AccountSettingsCard.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

/** Full user profile page with identity, level progress, stats, badges, interests, and settings. */
export default function Profile({ user, onUserUpdated, onSignedOut }) {
  const today = todayString();
  const [summary, setSummary] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [editingProfile, setEditingProfile] = useState(false);
  const [form, setForm] = useState({
    name: user.name || '',
    username: user.username || '',
    email: user.email || '',
    bio: user.bio || '',
    experienceLevel: user.experienceLevel || 'intermediate',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileMessage, setProfileMessage] = useState('');

  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setStatsLoading(true);
    setStatsError('');
    getSummary({ date: today, tzOffset: String(new Date().getTimezoneOffset()) }, controller.signal)
      .then(setSummary)
      .catch((err) => {
        if (err.name !== 'AbortError') setStatsError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setStatsLoading(false);
      });
    return () => controller.abort();
  }, [today, reloadKey]);

  const startEditingProfile = () => {
    setForm({
      name: user.name || '',
      username: user.username || '',
      email: user.email || '',
      bio: user.bio || '',
      experienceLevel: user.experienceLevel || 'intermediate',
    });
    setProfileError('');
    setProfileMessage('');
    setEditingProfile(true);
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileError('');
    setProfileMessage('');
    setSavingProfile(true);
    try {
      const result = await updateCurrentUser(form);
      onUserUpdated(result.user);
      setEditingProfile(false);
      setProfileMessage('Profile updated.');
    } catch (err) {
      setProfileError(err.fieldErrors?.username || err.fieldErrors?.email || err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarSave = async (nextAvatarUrl) => {
    setSavingAvatar(true);
    setProfileError('');
    setProfileMessage('');
    try {
      const result = await updateCurrentUser({ avatarUrl: nextAvatarUrl });
      onUserUpdated(result.user);
      setAvatarModalOpen(false);
      setProfileMessage(nextAvatarUrl ? 'Profile picture updated.' : 'Profile picture removed.');
    } catch (err) {
      setProfileError(err.message);
    } finally {
      setSavingAvatar(false);
    }
  };

  const levelData = summary?.levelProgress || { level: 1, xpInLevel: 0, xpForNextLevel: 100, percent: 0 };
  const totalXp = summary?.experiencePoints ?? 0;

  const statItems = [
    { label: 'Total Tasks Completed', value: summary?.tasksCompleted ?? 0, tone: 'indigo' },
    { label: 'Total Active Habits', value: summary?.activeHabits ?? 0, tone: 'emerald' },
    { label: 'Current Streak', value: `${summary?.dayStreak ?? 0}d`, tone: 'amber' },
    { label: 'Longest Streak', value: `${summary?.longestStreak ?? 0}d`, tone: 'orange' },
    { label: 'Total XP Earned', value: totalXp, tone: 'pink' },
  ];

  return (
    <section className="profile-page">
      <div className="page-head">
        <div>
          <p className="muted small date-eyebrow">PROFILE &amp; ACHIEVEMENTS</p>
          <h1>Your Profile</h1>
        </div>
      </div>

      {profileError && (
        <div className="alert alert-error" role="alert">
          {profileError}
        </div>
      )}
      {profileMessage && (
        <div className="alert alert-success" role="status">
          {profileMessage}
        </div>
      )}

      {/* Identity & Bio Hero */}
      <section className="profile-section profile-hero" aria-label="Profile overview">
        <div className="profile-identity">
          <div className="profile-avatar-wrap">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="avatar avatar-xl" />
            ) : (
              <div className="avatar avatar-xl">{user.name.charAt(0).toUpperCase()}</div>
            )}
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setAvatarModalOpen(true)}>
              Change Picture
            </button>
          </div>

          <div className="profile-details">
            <div className="profile-name-row">
              <div>
                <h2>{user.name}</h2>
                <p className="profile-username">
                  {user.username ? `@${user.username}` : 'No username set'}
                </p>
              </div>
              {!editingProfile && (
                <button type="button" className="btn btn-primary btn-sm" onClick={startEditingProfile}>
                  Edit Profile
                </button>
              )}
            </div>

            <p className="profile-bio">
              {user.bio || 'No short bio yet. Click Edit Profile to share a bit about yourself.'}
            </p>

            <div className="profile-meta-row">
              <span>{user.email}</span>
              <span>&middot;</span>
              <span>Joined {user.createdAt ? formatDay(user.createdAt) : 'Recently'}</span>
            </div>
          </div>
        </div>

        {editingProfile && (
          <form className="profile-edit-form" onSubmit={handleProfileSubmit}>
            <div className="field-row">
              <div className="field">
                <label htmlFor="profile-name">Full Name</label>
                <input
                  id="profile-name"
                  autoComplete="name"
                  value={form.name}
                  minLength={2}
                  maxLength={60}
                  required
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="profile-username">Username</label>
                <input
                  id="profile-username"
                  value={form.username}
                  maxLength={30}
                  placeholder="e.g. alex_dev"
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="profile-email">Email Address</label>
              <input
                id="profile-email"
                type="email"
                autoComplete="email"
                value={form.email}
                maxLength={254}
                required
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="profile-exp">Experience Level (used for difficulty estimation)</label>
              <select
                id="profile-exp"
                value={form.experienceLevel}
                onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl.value} value={lvl.value}>
                    {lvl.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="profile-bio">Short Bio</label>
              <textarea
                id="profile-bio"
                rows={2}
                maxLength={200}
                placeholder="Tell us about your goals or daily focus..."
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
              />
              <span className="field-hint">{form.bio.length}/200</span>
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setEditingProfile(false)}
                disabled={savingProfile}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Level & XP Progress */}
      {statsLoading && <Loading text="Loading your statistics and badges..." />}
      {!statsLoading && statsError && (
        <ErrorMessage message={statsError} onRetry={() => setReloadKey((k) => k + 1)} />
      )}

      {!statsLoading && !statsError && summary && (
        <>
          <section className="profile-section level-card" aria-label="Level and experience progress">
            <div className="level-top">
              <div className="level-badge-group">
                <span className="level-pill">Level {levelData.level}</span>
                <div>
                  <h2>Experience &amp; Level</h2>
                  <p className="muted small">{totalXp} Total XP Earned</p>
                </div>
              </div>
              <strong className="level-xp-next">
                {levelData.xpInLevel} / {levelData.xpForNextLevel} XP to Level {levelData.level + 1}
              </strong>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={levelData.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Level progress"
            >
              <div className="progress-fill" style={{ width: `${levelData.percent}%` }} />
            </div>
          </section>

          {/* Personal Statistics */}
          <section className="profile-section" aria-label="Personal statistics">
            <div className="section-head">
              <div>
                <h2>Personal Statistics</h2>
                <p className="muted small">Your overall activity across tasks, habits, and streaks.</p>
              </div>
            </div>
            <div className="profile-stats-grid">
              {statItems.map((item) => (
                <article key={item.label} className={`profile-stat-tile tone-${item.tone}`}>
                  <strong className="profile-stat-value">{item.value}</strong>
                  <span className="profile-stat-label">{item.label}</span>
                </article>
              ))}
            </div>
          </section>

          {/* Achievement Collection (Unlocked & Locked Badges) */}
          <AchievementCollection summary={summary} />
        </>
      )}

      {/* Personal Growth Interests */}
      <PersonalInterestsCard interests={user.interests || []} onUpdated={onUserUpdated} />

      {/* Account Settings */}
      <AccountSettingsCard onSignedOut={onSignedOut} />

      <AvatarPickerModal
        key={`${avatarModalOpen}-${user.avatarUrl || ''}`}
        open={avatarModalOpen}
        currentAvatar={user.avatarUrl}
        userName={user.name}
        saving={savingAvatar}
        onSave={handleAvatarSave}
        onClose={() => setAvatarModalOpen(false)}
      />
    </section>
  );
}
