import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { difficultyInfo } from '../utils/constants.js';

export default function HabitCard({ habit, busy, onCheckIn }) {
  const isMeasurable = habit.trackingType === 'measurable';
  const checkIn = habit.todayCheckIn;
  const completed = Boolean(checkIn?.isCompleted);
  const actual = checkIn?.actualValue ?? 0;
  const pct = Math.min(100, Math.round(checkIn?.completionPercentage ?? 0));
  const diff = difficultyInfo(habit.difficulty, 'habit');

  const [inputVal, setInputVal] = useState(String(actual));
  useEffect(() => {
    setInputVal(String(actual));
  }, [actual]);

  return (
    <li className={`task habit-card ${completed ? 'habit-done' : ''}`}>
      <span className="habit-flame-badge" aria-hidden="true">
        🔥
      </span>

      <div className="task-body">
        <Link to={`/habits/${habit._id}`} className="task-title">
          {habit.title}
        </Link>

        <div className="task-meta">
          <span className={`chip ${habit.isScheduledToday ? 'chip-habit' : ''}`}>
            {habit.isScheduledToday ? 'Scheduled today' : 'Rest day'}
          </span>
          <span className="chip chip-streak">
            🔥 {habit.currentStreak || 0}d streak
          </span>
          <span className={`chip chip-diff-${diff.value}`}>
            {diff.label} &middot; +{diff.xp} XP
          </span>
          {habit.category && (
            <span className="chip" style={{ borderColor: habit.category.color, color: habit.category.color }}>
              {habit.category.name}
            </span>
          )}
        </div>

        <div className="habit-progress-row">
          <div className="subtask-mini-progress">
            <div className="subtask-mini-track">
              <div
                className={`subtask-mini-fill ${completed ? 'is-complete' : ''}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="muted small">
              {isMeasurable
                ? `${actual} / ${habit.targetValue} ${habit.targetUnit} (${Math.round(checkIn?.completionPercentage ?? 0)}%)`
                : completed
                  ? 'Completed today (100%)'
                  : 'Target: 1 check-in (0%)'}
            </span>
          </div>
        </div>
      </div>

      <div className="habit-actions-col">
        {isMeasurable ? (
          <div className="habit-log-inline">
            <input
              type="number"
              min={0}
              max={100000}
              className="habit-num-input"
              value={inputVal}
              disabled={busy}
              onChange={(e) => setInputVal(e.target.value)}
              aria-label={`Progress for ${habit.title}`}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busy}
              onClick={() => onCheckIn(habit, { actualValue: Number(inputVal) || 0 })}
            >
              {completed ? 'Update' : 'Log'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className={`btn btn-sm ${completed ? 'btn-outline' : 'btn-primary'}`}
            disabled={busy}
            onClick={() => onCheckIn(habit, { completed: !completed })}
          >
            {completed ? 'Done Today ✓' : 'Check In'}
          </button>
        )}
      </div>
    </li>
  );
}
