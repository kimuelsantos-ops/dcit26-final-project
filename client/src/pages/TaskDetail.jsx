import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  addSubtask,
  completeTask,
  deleteSubtask,
  deleteTask,
  getTask,
  patchTask,
  updateSubtask,
} from '../api/client.js';
import { PRIORITIES, difficultyInfo, labelOf } from '../utils/constants.js';
import { formatDay, todayString } from '../utils/date.js';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import CompletionConfirmModal from '../components/CompletionConfirmModal.jsx';
import CelebrationModal from '../components/CelebrationModal.jsx';
import NotFound from './NotFound.jsx';

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const today = todayString();
  const flash = location.state?.message;

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const [newSubtask, setNewSubtask] = useState('');
  const [editingSubId, setEditingSubId] = useState('');
  const [editingSubTitle, setEditingSubTitle] = useState('');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [celebration, setCelebration] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setMissing(false);
    getTask(id, { date: today }, controller.signal)
      .then(setTask)
      .catch((err) => {
        if (err.name === 'AbortError') return;
        if (err.status === 404 || err.status === 400) setMissing(true);
        else setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, today, reloadKey]);

  const changeStatus = async (status) => {
    setBusy(true);
    setActionError('');
    try {
      const updated = await patchTask(id, { status });
      setTask(updated);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (newSubtask.trim().length < 2) return;
    setBusy(true);
    setActionError('');
    try {
      const updated = await addSubtask(id, newSubtask.trim());
      setTask(updated);
      setNewSubtask('');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSubtask = async (sub) => {
    setBusy(true);
    setActionError('');
    try {
      const updated = await updateSubtask(id, sub._id, { isCompleted: !sub.isCompleted });
      setTask(updated);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSubtaskEdit = async (subId) => {
    if (editingSubTitle.trim().length < 2) return;
    setBusy(true);
    setActionError('');
    try {
      const updated = await updateSubtask(id, subId, { title: editingSubTitle.trim() });
      setTask(updated);
      setEditingSubId('');
      setEditingSubTitle('');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSubtask = async (subId) => {
    setBusy(true);
    setActionError('');
    try {
      const updated = await deleteSubtask(id, subId);
      setTask(updated);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmDetailCompletion = async (reviewData) => {
    setBusy(true);
    setActionError('');
    try {
      const result = await completeTask(id, reviewData);
      setTask(result.task);
      setCompleteModalOpen(false);
      setCelebration({
        kind: 'task',
        item: result.task,
        xpEarned: result.xpEarned,
        actualDuration: result.task.actualDuration,
        completionDate: result.task.completionDate,
      });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    setActionError('');
    try {
      await deleteTask(id);
      navigate('/', { state: { message: 'Task deleted successfully' } });
    } catch (err) {
      setActionError(err.message);
      setConfirmOpen(false);
      setBusy(false);
    }
  };

  if (loading) return <Loading text="Loading task..." />;
  if (missing) return <NotFound message="This task could not be found. It may have been deleted." />;
  if (error) return <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />;
  if (!task) return null;

  const diff = difficultyInfo(task.difficulty, 'task');
  const isCompleted = task.status === 'completed';
  const allSubtasksDone = task.totalSubtasks > 0 && task.completedSubtasks === task.totalSubtasks;

  return (
    <article className="detail">
      <Link to="/" className="back-link">
        &larr; Back to dashboard
      </Link>

      {flash && <div className="alert alert-success">{flash}</div>}
      {actionError && <div className="alert alert-error">{actionError}</div>}

      <div className="detail-card">
        <div className="task-meta">
          <span className={`chip chip-priority-${task.priority || 'medium'}`}>
            {labelOf(PRIORITIES, task.priority || 'medium')} Priority
          </span>
          {task.category && (
            <span className="chip" style={{ borderColor: task.category.color, color: task.category.color }}>
              {task.category.name}
            </span>
          )}
          <span className={`chip chip-diff-${diff.value}`}>
            {diff.label} &middot; +{diff.xp} XP
          </span>
          <span className={`status-pill status-${task.status === 'completed' ? 'done' : task.status}`}>
            {task.status.replace('-', ' ')}
          </span>
        </div>

        <h1>{task.title}</h1>
        {task.description && <p className="detail-desc">{task.description}</p>}

        <dl className="detail-list">
          <dt>Start date</dt>
          <dd>{task.startDate ? formatDay(task.startDate) : 'None'}</dd>
          <dt>Due date</dt>
          <dd>{task.dueDate ? formatDay(task.dueDate) : 'None'}</dd>
          <dt>Estimated time</dt>
          <dd>{task.estimatedDuration ? `${task.estimatedDuration} minutes` : 'Not set'}</dd>
          {task.personalNotes && (
            <>
              <dt>Personal notes</dt>
              <dd>{task.personalNotes}</dd>
            </>
          )}
          {isCompleted && (
            <>
              <dt>Completed on</dt>
              <dd>{task.completionDate ? formatDay(task.completionDate) : 'Today'}</dd>
              <dt>Actual duration</dt>
              <dd>{task.actualDuration || '—'}</dd>
              <dt>Actual difficulty</dt>
              <dd>{task.actualDifficulty ? difficultyInfo(task.actualDifficulty, 'task').label : '—'}</dd>
              <dt>XP earned</dt>
              <dd>+{task.xpAwarded || 0} XP</dd>
              {task.completionNote && (
                <>
                  <dt>Reflection note</dt>
                  <dd>{task.completionNote}</dd>
                </>
              )}
              {task.evidenceUrl && (
                <>
                  <dt>Evidence</dt>
                  <dd>
                    <img src={task.evidenceUrl} alt="Task evidence" className="detail-evidence-img" />
                  </dd>
                </>
              )}
            </>
          )}
        </dl>

        {/* Subtasks Section */}
        <section className="subtasks-section" aria-label="Subtasks">
          <div className="section-head">
            <div>
              <h2>Subtasks</h2>
              <p className="muted small">
                {task.totalSubtasks > 0
                  ? `${task.completedSubtasks} of ${task.totalSubtasks} completed (${task.subtaskProgress}%)`
                  : 'Break this task down into smaller steps.'}
              </p>
            </div>
            {allSubtasksDone && !isCompleted && (
              <span className="chip chip-habit">Ready for final completion</span>
            )}
          </div>

          {task.totalSubtasks > 0 && (
            <div className="progress-track subtask-track">
              <div className="progress-fill" style={{ width: `${task.subtaskProgress}%` }} />
            </div>
          )}

          <ul className="subtask-list">
            {task.subtasks.map((sub) => (
              <li key={sub._id} className={`subtask-item ${sub.isCompleted ? 'is-done' : ''}`}>
                <input
                  type="checkbox"
                  className="check"
                  checked={sub.isCompleted}
                  disabled={busy}
                  onChange={() => handleToggleSubtask(sub)}
                  aria-label={`Toggle subtask: ${sub.title}`}
                />
                {editingSubId === sub._id ? (
                  <div className="inline-input-row subtask-edit-row">
                    <input
                      value={editingSubTitle}
                      maxLength={120}
                      onChange={(e) => setEditingSubTitle(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleSaveSubtaskEdit(sub._id)}
                      disabled={busy}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setEditingSubId('')}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="subtask-title">{sub.title}</span>
                    <div className="subtask-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setEditingSubId(sub._id);
                          setEditingSubTitle(sub.title);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-link-danger"
                        onClick={() => handleDeleteSubtask(sub._id)}
                        disabled={busy}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>

          <form className="inline-input-row mt-sm" onSubmit={handleAddSubtask}>
            <input
              value={newSubtask}
              maxLength={120}
              placeholder="Add a subtask..."
              onChange={(e) => setNewSubtask(e.target.value)}
              disabled={busy}
            />
            <button type="submit" className="btn btn-outline btn-sm" disabled={busy}>
              + Add
            </button>
          </form>
        </section>

        <div className="detail-actions">
          {!isCompleted ? (
            <>
              {task.status === 'pending' && (
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={busy}
                  onClick={() => changeStatus('in-progress')}
                >
                  Start Task
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => {
                  setActionError('');
                  setCompleteModalOpen(true);
                }}
              >
                Complete Task
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={() => changeStatus('in-progress')}
            >
              Reopen Task (no extra XP)
            </button>
          )}
          <Link to={`/tasks/${task._id}/edit`} className="btn btn-outline">
            Edit
          </Link>
          <button type="button" className="btn btn-danger" disabled={busy} onClick={() => setConfirmOpen(true)}>
            Delete
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this task?"
        message="This action cannot be undone once deleted."
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />

      <CompletionConfirmModal
        key={completeModalOpen ? task._id : 'closed'}
        task={completeModalOpen ? task : null}
        busy={busy}
        onConfirm={confirmDetailCompletion}
        onCancel={() => setCompleteModalOpen(false)}
      />

      <CelebrationModal data={celebration} onClose={() => setCelebration(null)} />
    </article>
  );
}
