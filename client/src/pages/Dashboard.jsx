import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  checkInHabit,
  completeTask,
  getCategories,
  getHabits,
  getSummary,
  getTasks,
  patchTask,
  snoozeHabitReminder,
} from '../api/client.js';
import { STATUSES } from '../utils/constants.js';
import { longToday, todayString } from '../utils/date.js';
import DashboardStats from '../components/DashboardStats.jsx';
import AchievementCard from '../components/AchievementCard.jsx';
import CategoryTabs from '../components/CategoryTabs.jsx';
import TaskFilters from '../components/TaskFilters.jsx';
import TaskCard from '../components/TaskCard.jsx';
import HabitCard from '../components/HabitCard.jsx';
import CompletionConfirmModal from '../components/CompletionConfirmModal.jsx';
import CelebrationModal from '../components/CelebrationModal.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import NotFound from './NotFound.jsx';

const NO_FILTERS = { search: '', type: '', status: '' };
const ACTIVE_STATUSES = STATUSES.filter((s) => s.value !== 'completed');

export default function Dashboard() {
  const { categoryId } = useParams();
  const location = useLocation();
  const flash = location.state?.message;
  const today = todayString();

  const [categories, setCategories] = useState([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tasks, setTasks] = useState([]);
  const [habits, setHabits] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [summaryKey, setSummaryKey] = useState(0);

  const [busyId, setBusyId] = useState('');
  const [actionError, setActionError] = useState('');
  const [pendingTask, setPendingTask] = useState(null);
  const [completing, setCompleting] = useState(false);
  const [celebration, setCelebration] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    getCategories(controller.signal)
      .then((data) => {
        setCategories(data);
        setCategoriesLoaded(true);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setCategoriesLoaded(true);
      });
    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search), 300);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    Promise.all([
      getTasks(
        { date: today, category: categoryId, search: debouncedSearch, status: filters.status },
        controller.signal
      ),
      getHabits({ date: today, category: categoryId, search: debouncedSearch }, controller.signal),
    ])
      .then(([taskList, habitList]) => {
        setTasks(taskList);
        setHabits(habitList.filter((h) => h.isActive !== false));
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [today, categoryId, debouncedSearch, filters.status, reloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    getSummary(
      { date: today, category: categoryId, tzOffset: String(new Date().getTimezoneOffset()) },
      controller.signal
    )
      .then(setSummary)
      .catch(() => { });
    return () => controller.abort();
  }, [today, categoryId, summaryKey, reloadKey]);

  const handleTaskStatusChange = async (task, status) => {
    setBusyId(task._id);
    setActionError('');
    try {
      const updated = await patchTask(task._id, { status });
      setTasks((list) => list.map((t) => (t._id === task._id ? updated : t)));
      setSummaryKey((k) => k + 1);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const confirmTaskCompletion = async (reviewData) => {
    if (!pendingTask) return;
    setCompleting(true);
    setActionError('');
    try {
      const result = await completeTask(pendingTask._id, reviewData);
      setTasks((list) => list.map((t) => (t._id === pendingTask._id ? result.task : t)));
      setSummaryKey((k) => k + 1);
      setCelebration({
        kind: 'task',
        item: result.task,
        xpEarned: result.xpEarned,
        actualDuration: result.task.actualDuration,
        completionDate: result.task.completionDate,
      });
      setPendingTask(null);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setCompleting(false);
    }
  };

  const handleHabitCheckIn = async (habit, payload) => {
    setBusyId(habit._id);
    setActionError('');
    try {
      const res = await checkInHabit(habit._id, { date: today, today, ...payload });
      setHabits((list) => list.map((h) => (h._id === habit._id ? res.habit : h)));
      setSummaryKey((k) => k + 1);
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
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleSnooze = async (habitId) => {
    try {
      const res = await snoozeHabitReminder(habitId, 60);
      setHabits((list) =>
        list.map((h) => (h._id === habitId ? { ...h, reminderSnoozedUntil: res.reminderSnoozedUntil } : h))
      );
    } catch {
      // Non-blocking
    }
  };

  if (categoryId && categoriesLoaded && !categories.some((c) => c._id === categoryId)) {
    return <NotFound message="This category could not be found." />;
  }

  const activeCategory = categories.find((c) => c._id === categoryId);
  const activeTasks = tasks.filter((t) => t.status !== 'completed' && t.status !== 'done');
  const dueReminders = habits.filter((h) => {
    if (!h.reminderEnabled || !h.isScheduledToday || h.todayCheckIn?.isCompleted) return false;
    if (h.reminderSnoozedUntil && new Date(h.reminderSnoozedUntil) > new Date()) return false;
    return true;
  });

  const taskStats = summary?.taskStats;
  const habitStats = summary?.habitStats;

  return (
    <>
      <div className="page-head">
        <div>
          <p className="muted small date-eyebrow">{longToday().toUpperCase()}</p>
          <h1>{activeCategory ? activeCategory.name : 'My Dashboard 👋'}</h1>
          <p className="muted small">Tasks measure what you accomplish. Habits build consistency.</p>
        </div>
        <div className="head-cta-group">
          <Link to="/tasks/new" className="btn btn-primary">
            + Add Task
          </Link>
          <Link to="/habits/new" className="btn btn-outline">
            + Add Habit
          </Link>
        </div>
      </div>

      {flash && <div className="alert alert-success">{flash}</div>}

      <DashboardStats summary={summary} />

      {/* Separated Task vs Habit Progress Overview */}
      {taskStats && habitStats && (
        <div className="split-progress-grid">
          <section className="progress" aria-label="Task statistics">
            <div className="progress-head">
              <h2>Task Progress</h2>
              <span className="progress-badge">{taskStats.completionRate}% done</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${taskStats.completionRate}%` }} />
            </div>
            <p className="progress-sub">
              {taskStats.completedTasks}/{taskStats.totalTasks} completed &middot; {taskStats.inProgressTasks} in
              progress &middot; {taskStats.pendingTasks} pending
              {taskStats.overdueTasks > 0 ? ` · ${taskStats.overdueTasks} overdue` : ''}
            </p>
          </section>

          <section className="progress" aria-label="Habit statistics">
            <div className="progress-head">
              <h2>Habit Consistency</h2>
              <span className="progress-badge">{habitStats.weeklyCompletionRate}% this week</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill habit-fill" style={{ width: `${habitStats.weeklyCompletionRate}%` }} />
            </div>
            <p className="progress-sub">
              {habitStats.completedToday}/{habitStats.scheduledToday} scheduled today &middot; Best streak:{' '}
              {habitStats.longestStreak}d &middot; Monthly: {habitStats.monthlyCompletionRate}%
            </p>
          </section>
        </div>
      )}

      {dueReminders.length > 0 && (
        <section className="reminder-banner" aria-label="Habit reminders">
          <strong>Scheduled Habit Reminders</strong>
          <div className="reminder-chips">
            {dueReminders.map((h) => (
              <div key={h._id} className="reminder-pill">
                <span>
                  ⏰ {h.title} ({h.reminderTime})
                </span>
                <button type="button" className="btn-link-muted" onClick={() => handleSnooze(h._id)}>
                  Snooze 1h
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <CategoryTabs categories={categories} />
      <TaskFilters
        filters={filters}
        onChange={setFilters}
        onClear={() => setFilters(NO_FILTERS)}
        statuses={ACTIVE_STATUSES}
      />

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {/* Separate Section 1: Today's Tasks */}
      {filters.type !== 'habit' && (
        <section className="today-panel" aria-label="Today's Tasks">
          <div className="panel-head">
            <h2>Today&apos;s Tasks</h2>
            {!loading && !error && (
              <span className="muted small">{activeTasks.length} active</span>
            )}
          </div>

          {loading && <Loading text="Loading tasks..." />}
          {!loading && error && <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />}
          {!loading && !error && activeTasks.length === 0 && (
            <EmptyState
              title="No active tasks"
              message="Create a goal-oriented task or view completed tasks in Task History."
              actionTo="/tasks/new"
              actionLabel="+ Add Task"
            />
          )}
          {!loading && !error && activeTasks.length > 0 && (
            <ul className="task-list">
              {activeTasks.map((task) => (
                <TaskCard
                  key={task._id}
                  task={task}
                  busy={busyId === task._id}
                  onStatusChange={handleTaskStatusChange}
                  onRequestComplete={(t) => {
                    setActionError('');
                    setPendingTask(t);
                  }}
                />
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Separate Section 2: Today's Habits */}
      {filters.type !== 'task' && (
        <section className="today-panel" aria-label="Today's Habits">
          <div className="panel-head">
            <h2>Today&apos;s Habits</h2>
            {!loading && !error && (
              <span className="muted small">{habits.length} active routines</span>
            )}
          </div>

          {loading && <Loading text="Loading habits..." />}
          {!loading && !error && habits.length === 0 && (
            <EmptyState
              title="No active habits"
              message="Add a recurring habit with a target and schedule to build consistency."
              actionTo="/habits/new"
              actionLabel="+ Add Habit"
            />
          )}
          {!loading && !error && habits.length > 0 && (
            <ul className="task-list">
              {habits.map((habit) => (
                <HabitCard
                  key={habit._id}
                  habit={habit}
                  busy={busyId === habit._id}
                  onCheckIn={handleHabitCheckIn}
                />
              ))}
            </ul>
          )}
        </section>
      )}

      {summary && <AchievementCard tasksCompleted={summary.tasksCompleted ?? 0} />}

      <CompletionConfirmModal
        key={pendingTask?._id || 'none'}
        task={pendingTask}
        busy={completing}
        onConfirm={confirmTaskCompletion}
        onCancel={() => setPendingTask(null)}
      />

      <CelebrationModal data={celebration} onClose={() => setCelebration(null)} />
    </>
  );
}
