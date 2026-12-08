import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCategories, getTasks, getXpHistory } from '../api/client.js';
import { PRIORITIES, STATUSES, difficultyInfo, labelOf } from '../utils/constants.js';
import { formatDay, todayString } from '../utils/date.js';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

/** Task History & XP Reward History page. */
export default function Accomplished() {
  const today = todayString();
  const [tab, setTab] = useState('tasks');
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: '', category: '', sort: 'newest' });
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tasks, setTasks] = useState([]);
  const [xpData, setXpData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getCategories(controller.signal).then(setCategories).catch(() => {});
    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search), 250);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    if (tab === 'xp') {
      getXpHistory({ limit: 50 }, controller.signal)
        .then(setXpData)
        .catch((err) => {
          if (err.name !== 'AbortError') setError(err.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    } else {
      getTasks(
        {
          date: today,
          status: filters.status,
          category: filters.category,
          search: debouncedSearch,
          sort: filters.sort,
        },
        controller.signal
      )
        .then(setTasks)
        .catch((err) => {
          if (err.name !== 'AbortError') setError(err.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }
    return () => controller.abort();
  }, [tab, today, filters.status, filters.category, debouncedSearch, filters.sort, reloadKey]);

  const setFilter = (k) => (e) => setFilters((p) => ({ ...p, [k]: e.target.value }));

  return (
    <section>
      <div className="page-head">
        <div>
          <p className="muted small date-eyebrow">HISTORY &amp; REWARDS</p>
          <h1>Task &amp; XP History</h1>
        </div>
        <div className="badge-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'tasks'}
            className={`badge-tab ${tab === 'tasks' ? 'active' : ''}`}
            onClick={() => setTab('tasks')}
          >
            Task History
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'xp'}
            className={`badge-tab ${tab === 'xp' ? 'active' : ''}`}
            onClick={() => setTab('xp')}
          >
            XP History
          </button>
        </div>
      </div>

      {tab === 'tasks' && (
        <section className="filters" aria-label="Task history filters">
          <input
            type="search"
            placeholder="Search tasks..."
            value={filters.search}
            onChange={setFilter('search')}
          />
          <div className="filter-row filter-row-4">
            <select value={filters.status} onChange={setFilter('status')} aria-label="Filter by status">
              <option value="">All Tasks</option>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <select value={filters.category} onChange={setFilter('category')} aria-label="Filter by category">
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select value={filters.sort} onChange={setFilter('sort')} aria-label="Sort tasks">
              <option value="newest">Sort: Newest</option>
              <option value="oldest">Sort: Oldest</option>
              <option value="dueDate">Sort: Due Date</option>
              <option value="priority">Sort: Priority</option>
              <option value="difficulty">Sort: Difficulty</option>
            </select>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setFilters({ search: '', status: '', category: '', sort: 'newest' })}
            >
              Clear
            </button>
          </div>
        </section>
      )}

      {loading && <Loading text="Loading history..." />}
      {!loading && error && <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

      {!loading && !error && tab === 'tasks' && (
        tasks.length === 0 ? (
          <EmptyState
            title="No tasks found"
            message="Create a task or adjust your filters to view task history."
            actionTo="/tasks/new"
            actionLabel="+ Add Task"
          />
        ) : (
          <ul className="task-list">
            {tasks.map((task) => {
              const estDiff = difficultyInfo(task.difficulty, 'task');
              const actDiff = task.actualDifficulty ? difficultyInfo(task.actualDifficulty, 'task') : null;
              return (
                <li key={task._id} className={`task ${task.status === 'completed' ? 'task-done' : ''}`}>
                  <span className="task-type-icon" aria-hidden="true">
                    {task.status === 'completed' ? '✓' : '○'}
                  </span>
                  <div className="task-body">
                    <Link to={`/tasks/${task._id}`} className="task-title">
                      {task.title}
                    </Link>
                    <div className="task-meta">
                      <span className={`chip chip-priority-${task.priority || 'medium'}`}>
                        {labelOf(PRIORITIES, task.priority || 'medium')}
                      </span>
                      <span className={`chip chip-diff-${estDiff.value}`}>{estDiff.label}</span>
                      {task.category && (
                        <span className="chip" style={{ borderColor: task.category.color, color: task.category.color }}>
                          {task.category.name}
                        </span>
                      )}
                      {task.status === 'completed' && (
                        <>
                          {task.completionDate && <span className="muted small">Completed {formatDay(task.completionDate)}</span>}
                          {task.xpAwarded > 0 && <span className="chip chip-xp">+{task.xpAwarded} XP</span>}
                          {actDiff && <span className="muted small">Actual: {actDiff.label}</span>}
                          {task.actualDuration && <span className="muted small">{task.actualDuration}</span>}
                        </>
                      )}
                    </div>
                  </div>
                  <span className={`status-pill status-${task.status === 'completed' ? 'done' : task.status}`}>
                    {task.status.replace('-', ' ')}
                  </span>
                </li>
              );
            })}
          </ul>
        )
      )}

      {!loading && !error && tab === 'xp' && (
        !xpData?.transactions?.length ? (
          <EmptyState
            title="No XP earned yet"
            message="Complete tasks or check in on habits to build your XP history."
            actionTo="/"
            actionLabel="Back to dashboard"
          />
        ) : (
          <ul className="task-list">
            {xpData.transactions.map((tx) => (
              <li key={tx._id} className="task">
                <span className="chip chip-xp">+{tx.xpAmount} XP</span>
                <div className="task-body">
                  <strong>{tx.activityTitle}</strong>
                  <p className="muted small">{tx.rewardDescription}</p>
                </div>
                <span className="muted small">{formatDay(tx.createdAt)}</span>
              </li>
            ))}
          </ul>
        )
      )}
    </section>
  );
}
