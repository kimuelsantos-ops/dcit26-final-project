import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { checkInHabit, deleteHabit, getHabit, snoozeHabitReminder, updateHabit } from '../api/client.js';
import { HABIT_FREQUENCIES, WEEKDAY_OPTIONS, difficultyInfo, labelOf } from '../utils/constants.js';
import { formatDay, todayString } from '../utils/date.js';
import HabitCalendar from '../components/HabitCalendar.jsx';
import CelebrationModal from '../components/CelebrationModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import NotFound from './NotFound.jsx';

export default function HabitDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const today = todayString();
  const flash = location.state?.message;

  const [habit, setHabit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  const [actualInput, setActualInput] = useState('0');
  const [reflectionNote, setReflectionNote] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [celebration, setCelebration] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setMissing(false);
    getHabit(id, { date: today }, controller.signal)
      .then((h) => {
        setHabit(h);
        setActualInput(String(h.todayCheckIn?.actualValue ?? 0));
        setReflectionNote(h.todayCheckIn?.reflectionNote || '');
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          if (err.status === 404 || err.status === 400) setMissing(true);
          else setError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, today, reloadKey]);

  const handleCheckInSubmit = async (e) => {
    e.preventDefault();
    if (!habit) return;
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      const payload =
        habit.trackingType === 'measurable'
          ? { date: today, today, actualValue: Number(actualInput) || 0, reflectionNote }
          : { date: today, today, completed: !habit.todayCheckIn?.isCompleted, reflectionNote };
      const res = await checkInHabit(id, payload);
      setHabit(res.habit);
      setActualInput(String(res.checkIn?.actualValue ?? 0));

      if (res.checkIn?.isCompleted && res.xpEarned > 0) {
        setCelebration({
          kind: 'habit',
          item: res.habit,
          xpEarned: res.xpEarned,
          streak: res.habit.currentStreak,
          weeklyProgress: `${res.habit.weeklyCompleted}/${res.habit.weeklyScheduled}`,
          bonusLabel: res.bonusLabel,
          nextMilestone:
            res.habit.currentStreak < 7
              ? `${7 - res.habit.currentStreak} more days to a 7-day streak!`
              : 'Amazing consistency!',
        });
      } else {
        setNotice(
          res.checkIn?.isCompleted
            ? 'Check-in saved!'
            : `Progress saved (${Math.round(res.checkIn?.completionPercentage || 0)}%). Reach 100% to complete today's target.`
        );
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const togglePause = async () => {
    setBusy(true);
    setActionError('');
    try {
      const updated = await updateHabit(id, { isActive: !habit.isActive });
      setHabit((prev) => ({ ...prev, ...updated }));
      setNotice(updated.isActive ? 'Habit resumed.' : 'Habit paused without losing history.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleArchive = async () => {
    setBusy(true);
    setActionError('');
    try {
      const updated = await updateHabit(id, { isArchived: !habit.isArchived });
      setHabit((prev) => ({ ...prev, ...updated }));
      setNotice(updated.isArchived ? 'Habit archived. History preserved.' : 'Habit restored.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSnooze = async () => {
    setBusy(true);
    setActionError('');
    try {
      await snoozeHabitReminder(id, 60);
      setNotice('Reminder snoozed for 1 hour.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await deleteHabit(id);
      navigate('/habits', { state: { message: 'Habit deleted.' } });
    } catch (err) {
      setActionError(err.message);
      setConfirmOpen(false);
      setBusy(false);
    }
  };

  if (loading) return <Loading text="Loading habit..." />;
  if (missing) return <NotFound message="This habit could not be found." />;
  if (error) return <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />;
  if (!habit) return null;

  const diff = difficultyInfo(habit.difficulty, 'habit');
  const isMeasurable = habit.trackingType === 'measurable';
  const checkIn = habit.todayCheckIn;
  const pct = Math.min(100, Math.round(checkIn?.completionPercentage ?? 0));
  const dayNames = (habit.scheduledDays || [])
    .map((d) => WEEKDAY_OPTIONS.find((w) => w.value === d)?.short)
    .filter(Boolean)
    .join(', ');

  return (
    <article className="detail">
      <Link to="/habits" className="back-link">
        &larr; Back to habits
      </Link>

      {flash && <div className="alert alert-success">{flash}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}
      {actionError && <div className="alert alert-error">{actionError}</div>}

      <div className="detail-card">
        <div className="task-meta">
          <span className="chip chip-habit">Habit</span>
          <span className="chip chip-streak">🔥 {habit.currentStreak}d streak</span>
          {habit.category && (
            <span className="chip" style={{ borderColor: habit.category.color, color: habit.category.color }}>
              {habit.category.name}
            </span>
          )}
          <span className={`chip chip-diff-${diff.value}`}>
            {diff.label} &middot; +{diff.xp} XP
          </span>
          {!habit.isActive && <span className="status-pill status-pending">Paused</span>}
          {habit.isArchived && <span className="status-pill status-pending">Archived</span>}
        </div>

        <h1>{habit.title}</h1>
        {habit.description && <p className="detail-desc">{habit.description}</p>}

        {/* Habit KPI strip */}
        <div className="habit-kpi-strip">
          <div className="habit-kpi-box">
            <strong>{habit.currentStreak}d</strong>
            <span className="muted small">Current Streak</span>
          </div>
          <div className="habit-kpi-box">
            <strong>{habit.longestStreak}d</strong>
            <span className="muted small">Longest Streak</span>
          </div>
          <div className="habit-kpi-box">
            <strong>{habit.weeklyCompletionRate}%</strong>
            <span className="muted small">Weekly Rate</span>
          </div>
          <div className="habit-kpi-box">
            <strong>{habit.monthlyCompletionRate}%</strong>
            <span className="muted small">Monthly Rate</span>
          </div>
          <div className="habit-kpi-box">
            <strong>{habit.totalCheckIns}</strong>
            <span className="muted small">Total Check-Ins</span>
          </div>
        </div>

        {/* Today's Check-In */}
        <form className="habit-checkin-box" onSubmit={handleCheckInSubmit}>
          <div className="section-head">
            <div>
              <h2>Today&apos;s Check-In</h2>
              <p className="muted small">
                Target: {isMeasurable ? `${habit.targetValue} ${habit.targetUnit}` : '1 check-in'} &middot;{' '}
                {habit.isScheduledToday ? 'Scheduled today' : 'Rest day'}
              </p>
            </div>
            <strong>{Math.round(checkIn?.completionPercentage ?? 0)}%</strong>
          </div>

          <div className="progress-track subtask-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>

          {isMeasurable && (
            <div className="field mt-sm">
              <label htmlFor="hd-actual">Actual Progress ({habit.targetUnit})</label>
              <input
                id="hd-actual"
                type="number"
                min={0}
                max={100000}
                value={actualInput}
                onChange={(e) => setActualInput(e.target.value)}
                disabled={busy}
              />
            </div>
          )}

          <div className="field mt-sm">
            <label htmlFor="hd-note">Check-In Reflection (optional)</label>
            <input
              id="hd-note"
              maxLength={500}
              placeholder="How did today's session go?"
              value={reflectionNote}
              onChange={(e) => setReflectionNote(e.target.value)}
              disabled={busy}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={busy}>
            {isMeasurable
              ? 'Save Today’s Progress'
              : checkIn?.isCompleted
                ? 'Mark Not Completed'
                : 'Complete Today’s Check-In'}
          </button>
        </form>

        <dl className="detail-list">
          <dt>Schedule</dt>
          <dd>
            {labelOf(HABIT_FREQUENCIES, habit.frequency)} ({dayNames})
          </dd>
          <dt>Reminder</dt>
          <dd>
            {habit.reminderEnabled ? `Enabled at ${habit.reminderTime}` : 'Disabled'}
            {habit.reminderEnabled && habit.isScheduledToday && (
              <button type="button" className="btn btn-outline btn-sm ml-sm" onClick={handleSnooze} disabled={busy}>
                Snooze 1h
              </button>
            )}
          </dd>
          {habit.personalNotes && (
            <>
              <dt>Personal notes</dt>
              <dd>{habit.personalNotes}</dd>
            </>
          )}
        </dl>

        <HabitCalendar habit={habit} checkIns={habit.checkIns || []} />

        {habit.checkIns?.length > 0 && (
          <section className="habit-history-box" aria-label="Check-in history">
            <h3>Recent Check-Ins</h3>
            <ul className="task-list">
              {habit.checkIns.slice(0, 10).map((ci) => (
                <li key={ci._id} className="task">
                  <span className={`status-pill ${ci.isCompleted ? 'status-done' : 'status-pending'}`}>
                    {ci.isCompleted ? 'Completed' : 'Partial'}
                  </span>
                  <div className="task-body">
                    <strong>{formatDay(ci.checkInDate)}</strong>
                    <span className="muted small">
                      {' '}&middot; {ci.actualValue} / {habit.targetValue} {habit.targetUnit} ({Math.round(ci.completionPercentage)}%)
                    </span>
                    {ci.reflectionNote && <p className="muted small">{ci.reflectionNote}</p>}
                  </div>
                  {ci.xpEarned > 0 && <span className="chip chip-xp">+{ci.xpEarned} XP</span>}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="detail-actions">
          <Link to={`/habits/${habit._id}/edit`} className="btn btn-outline">
            Edit Habit
          </Link>
          <button type="button" className="btn btn-outline" onClick={togglePause} disabled={busy}>
            {habit.isActive ? 'Pause Habit' : 'Resume Habit'}
          </button>
          <button type="button" className="btn btn-outline" onClick={toggleArchive} disabled={busy}>
            {habit.isArchived ? 'Unarchive' : 'Archive'}
          </button>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmOpen(true)} disabled={busy}>
            Delete
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this habit?"
        message="All check-in history for this habit will also be permanently deleted. Consider pausing or archiving instead."
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />

      <CelebrationModal data={celebration} onClose={() => setCelebration(null)} />
    </article>
  );
}
