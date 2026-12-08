import { Link } from 'react-router-dom';
import { PRIORITIES, difficultyInfo, labelOf } from '../utils/constants.js';
import { formatDay } from '../utils/date.js';

export default function TaskCard({ task, busy, onStatusChange, onRequestComplete }) {
  const completed = task.status === 'completed' || task.status === 'done';
  const overdue = task.status === 'overdue';
  const diff = difficultyInfo(task.difficulty, 'task');
  const priorityLabel = labelOf(PRIORITIES, task.priority || 'medium');

  return (
    <li className={`task task-card-goal ${completed ? 'task-done' : ''} ${overdue ? 'task-overdue' : ''}`}>
      <span className="task-type-icon" aria-hidden="true">
        {completed ? '✓' : '○'}
      </span>

      <div className="task-body">
        <Link to={`/tasks/${task._id}`} className="task-title">
          {task.title}
        </Link>

        <div className="task-meta">
          <span className={`chip chip-priority-${task.priority || 'medium'}`}>{priorityLabel}</span>
          <span className={`chip chip-diff-${diff.value}`}>
            {diff.label} &middot; +{diff.xp} XP
          </span>
          {task.category && (
            <span className="chip" style={{ borderColor: task.category.color, color: task.category.color }}>
              {task.category.name}
            </span>
          )}
          {task.estimatedDuration && <span className="muted small">~{task.estimatedDuration} min</span>}
          {task.dueDate && (
            <span className={`small ${overdue ? 'text-danger' : 'muted'}`}>
              {overdue ? 'Overdue · ' : 'Due '}
              {formatDay(task.dueDate)}
            </span>
          )}
        </div>

        {task.totalSubtasks > 0 && (
          <div className="subtask-mini-progress">
            <div className="subtask-mini-track">
              <div className="subtask-mini-fill" style={{ width: `${task.subtaskProgress}%` }} />
            </div>
            <span className="muted small">
              {task.completedSubtasks}/{task.totalSubtasks} subtasks ({task.subtaskProgress}%)
            </span>
          </div>
        )}
      </div>

      <div className="task-actions-col">
        {completed ? (
          <span className="status-pill status-done">Completed</span>
        ) : (
          <>
            <select
              className="status-select"
              value={overdue ? 'in-progress' : task.status}
              disabled={busy}
              onChange={(e) => onStatusChange(task, e.target.value)}
              aria-label={`Status of ${task.title}`}
            >
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
            </select>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busy}
              onClick={() => onRequestComplete(task)}
            >
              Complete Task
            </button>
          </>
        )}
      </div>
    </li>
  );
}
