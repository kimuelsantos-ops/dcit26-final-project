import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { checkInHabit, getHabits } from '../api/client.js';
import { todayString } from '../utils/date.js';
import HabitCard from '../components/HabitCard.jsx';
import CelebrationModal from '../components/CelebrationModal.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

/** Dedicated Habit Tracker & Habit History view. */
export default function Habits() {
  const today = todayString();
  const [tab, setTab] = useState('active');
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState('');
  const [actionError, setActionError] = useState('');
  const [celebration, setCelebration] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getHabits({ date: today, includeArchived: 'true' }, controller.signal)
      .then(setHabits)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [today, reloadKey]);

  const handleCheckIn = async (habit, payload) => {
    setBusyId(habit._id);
    setActionError('');
    try {
      const res = await checkInHabit(habit._id, { date: today, today, ...payload });
      setHabits((prev) => prev.map((h) => (h._id === habit._id ? res.habit : h)));
      if (res.checkIn?.isCompleted && res.xpEarned > 0) {
        setCelebration({
          kind: 'habit',
          item: res.habit,
          xpEarned: res.xpEarned,
          streak: res.habit.currentStreak,
          weeklyProgress: `${res.habit.weeklyCompleted}/${res.habit.weeklyScheduled}`,
          bonusLabel: res.bonusLabel,
        });
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const activeHabits = habits.filter((h) => h.isActive !== false && !h.isArchived);
  const pausedOrArchived = habits.filter((h) => h.isActive === false || h.isArchived);
  const visible = tab === 'active' ? activeHabits : pausedOrArchived;

  return (
    <section>
      <div className="page-head">
        <div>
          <p className="muted small date-eyebrow">CONSISTENCY &amp; ROUTINES</p>
          <h1>Habits</h1>
        </div>
        <Link to="/habits/new" className="btn btn-primary">
          + Add Habit
        </Link>
      </div>

      <div className="badge-tabs mb-sm" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'active'}
          className={`badge-tab ${tab === 'active' ? 'active' : ''}`}
          onClick={() => setTab('active')}
        >
          Active ({activeHabits.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'paused'}
          className={`badge-tab ${tab === 'paused' ? 'active' : ''}`}
          onClick={() => setTab('paused')}
        >
          Paused / Archived ({pausedOrArchived.length})
        </button>
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}
      {loading && <Loading text="Loading your habits..." />}
      {!loading && error && <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

      {!loading && !error && visible.length === 0 && (
        <EmptyState
          title={tab === 'active' ? 'No active habits yet' : 'No paused or archived habits'}
          message={
            tab === 'active'
              ? 'Create a habit with a target and schedule to start building streaks.'
              : 'Paused or archived habits keep all their check-in history here.'
          }
          actionTo={tab === 'active' ? '/habits/new' : undefined}
          actionLabel="+ Add Habit"
        />
      )}

      {!loading && !error && visible.length > 0 && (
        <ul className="task-list">
          {visible.map((habit) => (
            <HabitCard
              key={habit._id}
              habit={habit}
              busy={busyId === habit._id}
              onCheckIn={handleCheckIn}
            />
          ))}
        </ul>
      )}

      <CelebrationModal data={celebration} onClose={() => setCelebration(null)} />
    </section>
  );
}
