import { difficultyInfo } from '../utils/constants.js';
import { formatDay } from '../utils/date.js';

const CONFETTI_PIECES = [
  { left: '8%', delay: '0s', color: '#4f46e5', size: 10 },
  { left: '16%', delay: '0.15s', color: '#10b981', size: 8 },
  { left: '24%', delay: '0.05s', color: '#f59e0b', size: 11 },
  { left: '34%', delay: '0.22s', color: '#ec4899', size: 9 },
  { left: '44%', delay: '0.1s', color: '#06b6d4', size: 10 },
  { left: '54%', delay: '0.18s', color: '#8b5cf6', size: 8 },
  { left: '64%', delay: '0.04s', color: '#10b981', size: 11 },
  { left: '74%', delay: '0.2s', color: '#f59e0b', size: 9 },
  { left: '84%', delay: '0.12s', color: '#ec4899', size: 10 },
  { left: '92%', delay: '0.08s', color: '#4f46e5', size: 8 },
];

/** Distinct celebration popups for Tasks (goal completion) and Habits (consistency check-in). */
export default function CelebrationModal({ data, onClose }) {
  if (!data) return null;

  const isHabit = data.kind === 'habit';
  const item = data.item || data.task || {};
  const diff = difficultyInfo(item.difficulty, isHabit ? 'habit' : 'task');

  return (
    <div className="overlay celebration-overlay" role="dialog" aria-modal="true" aria-labelledby="celebration-title">
      <div className="dialog celebration-dialog">
        <div className="confetti-layer" aria-hidden="true">
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              className="confetti-piece"
              style={{
                left: piece.left,
                animationDelay: piece.delay,
                backgroundColor: piece.color,
                width: `${piece.size}px`,
                height: `${piece.size}px`,
              }}
            />
          ))}
        </div>

        <div className="celebration-check-wrap" aria-hidden="true">
          <span className="celebration-ring celebration-ring-outer" />
          <span className="celebration-ring celebration-ring-inner" />
          <span className="celebration-check-circle">
            {isHabit ? (
              <span className="celebration-flame">🔥</span>
            ) : (
              <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 13l4 4L19 7" />
              </svg>
            )}
          </span>
        </div>

        <h2 id="celebration-title" className="celebration-heading">
          {isHabit ? 'Habit Check-In Successful!' : 'Task Completed!'}
        </h2>
        <p className="muted celebration-sub">
          {isHabit
            ? "You're building consistency! Every small action contributes to a better version of yourself."
            : 'You did it! Another goal accomplished. Every completed task brings you one step closer to your goals.'}
        </p>

        {isHabit && (data.streak || 0) > 0 && (
          <div className="celebration-streak">
            <span aria-hidden="true">🔥</span> {data.streak} day streak
          </div>
        )}

        <div className="celebration-task-card">
          <div className="celebration-task-main">
            <strong>{item.title}</strong>
            {item.category?.name && (
              <span className="muted small" style={{ color: item.category.color }}>
                {item.category.name}
              </span>
            )}
            <div className="celebration-chips">
              <span className="chip chip-xp">+{data.xpEarned ?? diff.xp} XP</span>
              <span className={`chip chip-diff-${diff.value}`}>{diff.label}</span>
              {!isHabit && data.actualDuration && <span className="chip">{data.actualDuration}</span>}
              {!isHabit && data.completionDate && <span className="chip">{formatDay(data.completionDate)}</span>}
              {isHabit && data.weeklyProgress && <span className="chip">Week: {data.weeklyProgress}</span>}
            </div>
            {data.bonusLabel && <p className="celebration-note">Bonus: {data.bonusLabel}</p>}
            {isHabit && data.nextMilestone && <p className="celebration-note">{data.nextMilestone}</p>}
          </div>
          <span className="celebration-mini-check" aria-hidden="true">
            ✓
          </span>
        </div>

        <button type="button" className="btn btn-primary btn-block celebration-cta" onClick={onClose}>
          Keep Going!
        </button>
      </div>
    </div>
  );
}
