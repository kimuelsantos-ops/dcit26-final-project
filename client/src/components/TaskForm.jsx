import { useState } from 'react';
import { Link } from 'react-router-dom';
import { estimateTaskDifficulty } from '../api/client.js';
import { PRIORITIES } from '../utils/constants.js';
import { toDateInput } from '../utils/date.js';
import DifficultyPicker from './DifficultyPicker.jsx';

function validate(v) {
  const e = {};
  const title = v.title.trim();
  if (title.length < 3) e.title = 'Task title must be at least 3 characters';
  else if (title.length > 100) e.title = 'Task title must be at most 100 characters';
  if (!v.category) e.category = 'Please choose a category';
  if (!v.description.trim()) e.description = 'Task description is required';
  else if (v.description.length > 1000) e.description = 'Description must be at most 1000 characters';
  if (v.estimatedDuration && (Number(v.estimatedDuration) < 1 || Number(v.estimatedDuration) > 10080)) {
    e.estimatedDuration = 'Estimated duration must be between 1 and 10080 minutes';
  }
  return e;
}

export default function TaskForm({
  categories,
  initialValues,
  onSubmit,
  submitLabel = 'Save Task',
  submitting = false,
  serverError = '',
  serverFieldErrors = {},
  showStatus = false,
  cancelTo = '/',
}) {
  const isEditing = Boolean(initialValues?._id);
  const [values, setValues] = useState({
    title: initialValues?.title || '',
    description: initialValues?.description || '',
    category: initialValues?.category?._id || initialValues?.category || categories[0]?._id || '',
    priority: initialValues?.priority || 'medium',
    difficulty: initialValues?.difficulty || 'moderate',
    estimatedDifficulty: initialValues?.estimatedDifficulty || '',
    status: initialValues?.status === 'in-progress' ? 'in-progress' : 'pending',
    startDate: toDateInput(initialValues?.startDate),
    dueDate: toDateInput(initialValues?.dueDate),
    estimatedDuration: initialValues?.estimatedDuration || '',
    personalNotes: initialValues?.personalNotes || '',
  });
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [subtasks, setSubtasks] = useState([]);
  const [estimationFactors, setEstimationFactors] = useState([]);
  const [estimating, setEstimating] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleEstimate = async () => {
    setEstimating(true);
    try {
      const res = await estimateTaskDifficulty({
        title: values.title,
        description: values.description,
        estimatedDuration: values.estimatedDuration,
        subtasksCount: isEditing ? initialValues?.subtasks?.length || 0 : subtasks.length,
      });
      setValues((prev) => ({
        ...prev,
        difficulty: res.difficulty,
        estimatedDifficulty: res.difficulty,
      }));
      setEstimationFactors(res.factors || []);
    } catch {
      // Non-blocking recommendation
    } finally {
      setEstimating(false);
    }
  };

  const addDraftSubtask = () => {
    const t = subtaskDraft.trim();
    if (t.length < 2) return;
    setSubtasks((prev) => [...prev, t]);
    setSubtaskDraft('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      category: values.category,
      priority: values.priority,
      difficulty: values.difficulty,
      estimatedDifficulty: values.estimatedDifficulty || values.difficulty,
      startDate: values.startDate || null,
      dueDate: values.dueDate || null,
      estimatedDuration: values.estimatedDuration ? Number(values.estimatedDuration) : null,
      personalNotes: values.personalNotes.trim(),
    };
    if (showStatus && initialValues?.status !== 'completed') {
      payload.status = values.status;
    }
    if (!isEditing && subtasks.length > 0) {
      payload.subtasks = subtasks;
    }
    onSubmit(payload);
  };

  const err = (name) => errors[name] || serverFieldErrors[name];

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {serverError && (
        <div className="alert alert-error" role="alert">
          {serverError}
        </div>
      )}

      <div className="field">
        <label htmlFor="title">Task Title *</label>
        <input
          id="title"
          name="title"
          value={values.title}
          onChange={handleChange}
          maxLength={100}
          placeholder="e.g. Prepare for Final Examination"
        />
        {err('title') && <span className="field-error">{err('title')}</span>}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="category">Category *</label>
          <select id="category" name="category" value={values.category} onChange={handleChange}>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          {err('category') && <span className="field-error">{err('category')}</span>}
        </div>
        <div className="field">
          <label htmlFor="priority">Priority Level *</label>
          <select id="priority" name="priority" value={values.priority} onChange={handleChange}>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="description">Task Description *</label>
        <textarea
          id="description"
          name="description"
          rows={3}
          value={values.description}
          onChange={handleChange}
          maxLength={1000}
          placeholder="Describe the goal, scope, or requirements..."
        />
        <span className="field-hint">{values.description.length}/1000</span>
        {err('description') && <span className="field-error">{err('description')}</span>}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="startDate">Start Date (optional)</label>
          <input id="startDate" name="startDate" type="date" value={values.startDate} onChange={handleChange} />
        </div>
        <div className="field">
          <label htmlFor="dueDate">Due Date (optional)</label>
          <input id="dueDate" name="dueDate" type="date" value={values.dueDate} onChange={handleChange} />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="estimatedDuration">Estimated Duration in minutes (optional)</label>
          <input
            id="estimatedDuration"
            name="estimatedDuration"
            type="number"
            min={1}
            max={10080}
            placeholder="e.g. 60"
            value={values.estimatedDuration}
            onChange={handleChange}
          />
          {err('estimatedDuration') && <span className="field-error">{err('estimatedDuration')}</span>}
        </div>
        {showStatus && initialValues?.status !== 'completed' && (
          <div className="field">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" value={values.status} onChange={handleChange}>
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
            </select>
          </div>
        )}
      </div>

      <DifficultyPicker
        kind="task"
        value={values.difficulty}
        estimatedDifficulty={values.estimatedDifficulty}
        estimationFactors={estimationFactors}
        estimating={estimating}
        onEstimate={handleEstimate}
        onChange={(difficulty) => setValues((prev) => ({ ...prev, difficulty }))}
      />

      {!isEditing && (
        <div className="field">
          <label htmlFor="subtask-draft">Subtasks (optional)</label>
          <div className="inline-input-row">
            <input
              id="subtask-draft"
              value={subtaskDraft}
              maxLength={120}
              placeholder="e.g. Review Chapter 1"
              onChange={(e) => setSubtaskDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addDraftSubtask();
                }
              }}
            />
            <button type="button" className="btn btn-outline btn-sm" onClick={addDraftSubtask}>
              + Add Step
            </button>
          </div>
          {subtasks.length > 0 && (
            <ul className="draft-subtask-list">
              {subtasks.map((st, idx) => (
                <li key={`${st}-${idx}`} className="draft-subtask-item">
                  <span>{st}</span>
                  <button
                    type="button"
                    className="btn-link-danger"
                    onClick={() => setSubtasks((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="field">
        <label htmlFor="personalNotes">Personal Notes (optional)</label>
        <textarea
          id="personalNotes"
          name="personalNotes"
          rows={2}
          maxLength={1000}
          placeholder="Reminders, links, or study tips..."
          value={values.personalNotes}
          onChange={handleChange}
        />
      </div>

      <div className="form-actions">
        <Link to={cancelTo} className="btn btn-outline">
          Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
