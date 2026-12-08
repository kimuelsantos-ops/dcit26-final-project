import { useState } from 'react';
import { evaluateBadges } from '../utils/badges.js';

function BadgeCard({ badge }) {
  return (
    <article
      className={`badge-card ${badge.unlocked ? 'is-unlocked' : 'is-locked'}`}
      style={{ '--badge-accent': badge.accent }}
    >
      <div className="badge-card-top">
        <span className="badge-medal" aria-hidden="true">
          {badge.unlocked ? badge.glyph : '🔒'}
        </span>
        <span className={`badge-status ${badge.unlocked ? 'unlocked' : 'locked'}`}>
          {badge.unlocked ? 'Unlocked' : 'Locked'}
        </span>
      </div>
      <strong>{badge.title}</strong>
      <p className="muted small">{badge.description}</p>
      <div className="badge-progress">
        <div className="badge-progress-track">
          <div className="badge-progress-fill" style={{ width: `${badge.percent}%` }} />
        </div>
        <span className="muted small">
          {badge.current} / {badge.target}
        </span>
      </div>
    </article>
  );
}

/** Achievement showcase displaying unlocked and locked badges. */
export default function AchievementCollection({ summary }) {
  const [tab, setTab] = useState('all');
  const { all, unlocked, locked } = evaluateBadges(summary);

  const visible = tab === 'unlocked' ? unlocked : tab === 'locked' ? locked : all;

  return (
    <section className="profile-section" aria-label="Achievement collection">
      <div className="section-head">
        <div>
          <h2>Achievement Collection</h2>
          <p className="muted small">
            {unlocked.length} of {all.length} badges unlocked
          </p>
        </div>
        <div className="badge-tabs" role="tablist" aria-label="Filter badges">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'all'}
            className={`badge-tab ${tab === 'all' ? 'active' : ''}`}
            onClick={() => setTab('all')}
          >
            All ({all.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'unlocked'}
            className={`badge-tab ${tab === 'unlocked' ? 'active' : ''}`}
            onClick={() => setTab('unlocked')}
          >
            Unlocked ({unlocked.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'locked'}
            className={`badge-tab ${tab === 'locked' ? 'active' : ''}`}
            onClick={() => setTab('locked')}
          >
            Locked ({locked.length})
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="state-box">
          <p>
            {tab === 'unlocked'
              ? 'No badges unlocked yet. Complete tasks and habits to earn your first badge!'
              : 'All badges unlocked! You collected every achievement.'}
          </p>
        </div>
      ) : (
        <div className="badge-grid">
          {visible.map((badge) => (
            <BadgeCard key={badge.id} badge={badge} />
          ))}
        </div>
      )}
    </section>
  );
}
