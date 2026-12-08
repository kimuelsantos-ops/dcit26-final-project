import { useState } from 'react';
import { Link } from 'react-router-dom';
import { estimateHabitDifficulty } from '../api/client.js';
import { HABIT_FREQUENCIES, WEEKDAY_OPTIONS, daysForFrequency } from '../utils/constants.js';
import { toDateInput } from '../utils/date.js';
import DifficultyPicker from './DifficultyPicker.jsx';

function validate(v) {
  const e = {};
  if (v.title.trim().length < 3) e.title = 'Habit name must be at least 3 characters';
  else if (v.title.trim().length > 100) e.title = 'Habit name must be at most 100 characters';
  if (!v.category) e.category = 'Please choose a category';
  if (!v.description.trim()) e.description = 'Habit description is required';
  if (v.trackingType === 'measurable') {
    if (!v.targetValue || Number(v.targetValue) < 1) e.targetValue = 'Target must be at least 1';
    if (!v.targetUnit.trim()) e.targetUnit = 'Please enter a unit (e.g. glasses, pages, minutes)';
  }
  if (!v.scheduledDays || v.scheduledDays.length === 0) {
    e.scheduledDays = 'Select at least one scheduled day';
  }
  return e;
}

export default function HabitForm({
  categories,
  initialValues,
  onSubmit,
  submitLabel = 'Save Habit',
  submitting = false,
  serverError = '',
  serverFieldErrors = {},
  cancelTo = '/habits',
}) {
  const [values, setValues] = useState({
    title: initialValues?.title || '',
    description: initialValues?.description || '',
    category: initialValues?.category?._id || initialValues?.category || categories[0]?._id || '',
    difficulty: initialValues?.difficulty || 'moderate',
    estimatedDifficulty: initialValues?.estimatedDifficulty || '',
    trackingType: initialValues?.trackingType || 'yes-no',
    targetValue: initialValues?.targetValue || 8,
    targetUnit: initialValues?.targetUnit || 'glasses',
    frequency: initialValues?.frequency || 'every-day',
    scheduledDays: initialValues?.scheduledDays || [0, 1, 2, 3, 4, 5, 6],
    reminderEnabled: Boolean(initialValues?.reminderEnabled),
    reminderTime: initialValues?.reminderTime || '08:00',
    startDate: toDateInput(initialValues?.startDate),
    personalNotes: initialValues?.personalNotes || '',
  });
  const [estimationFactors, setEstimationFactors] = useState([]);
  const [estimating, setEstimating] = useState(false);
  const [errors, setErrors] = useState({});

  const handleFrequencyChange = (freq) => {
    const defaultDays = daysForFrequency(freq, freq === 'custom' ? values.scheduledDays : []);
    setValues((prev) => ({ ...prev, frequency: freq, scheduledDays: defaultDays }));
    if (errors.scheduledDays) setErrors((prev) => ({ ...prev, scheduledDays: undefined }));
  };

  const toggleDay = (dayNum) => {
    setValues((prev) => {
      const exists = prev.scheduledDays.includes(dayNum);
      const nextDays = exists
        ? prev.scheduledDays.filter((d) => d !== dayNum)
        : [...prev.scheduledDays, dayNum].sort((a, b) => a - b);
      return { ...prev, scheduledDays: nextDays };
    });
    if (errors.scheduledDays) setErrors((prev) => ({ ...prev, scheduledDays: undefined }));
  };

  const handleEstimate = async () => {
    setEstimating(true);
    try {
      const res = await estimateHabitDifficulty({
        title: values.title,
        description: values.description,
        trackingType: values.trackingType,
        targetValue: values.targetValue,
        targetUnit: values.targetUnit,
        frequency: values.frequency,
        scheduledDays: values.scheduledDays,
      });
      setValues((prev) => ({
        ...prev,
        difficulty: res.difficulty,
        estimatedDifficulty: res.difficulty,
      }));
      setEstimationFactors(res.factors || []);
    } catch {
      // Non-blocking
    } finally {
      setEstimating(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    onSubmit({
      title: values.title.trim(),
      description: values.description.trim(),
      category: values.category,
      difficulty: values.difficulty,
      estimatedDifficulty: values.estimatedDifficulty || values.difficulty,
      trackingType: values.trackingType,
      targetValue: values.trackingType === 'measurable' ? Number(values.targetValue) : 1,
      targetUnit: values.trackingType === 'measurable' ? values.targetUnit.trim() : 'time',
      frequency: values.frequency,
      scheduledDays: values.scheduledDays,
      reminderEnabled: values.reminderEnabled,
      reminderTime: values.reminderTime,
      startDate: values.startDate || null,
      personalNotes: values.personalNotes.trim(),
    });
  };

  const err = (name) => errors[name] || serverFieldErrors[name];
  const needsDaySelection = ['custom', '3-times-week', '4-times-week', '5-times-week'].includes(values.frequency);

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {serverError && (
        <div className="alert alert-error" role="alert">
          {serverError}
        </div>
      )}

      <div className="field">
        <label htmlFor="h-title">Habit Name *</label>
        <input
          id="h-title"
          value={values.title}
          maxLength={100}
          placeholder="e.g. Drink 8 glasses of water"
          onChange={(e) => setValues((p) => ({ ...p, title: e.target.value }))}
        />
        {err('title') && <span className="field-error">{err('title')}</span>}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="h-category">Category *</label>
          <select
            id="h-category"
            value={values.category}
            onChange={(e) => setValues((p) => ({ ...p, category: e.target.value }))}
          >
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          {err('category') && <span className="field-error">{err('category')}</span>}
        </div>
        <div className="field">
          <label htmlFor="h-tracking">Tracking Method *</label>
          <select
            id="h-tracking"
            value={values.trackingType}
            onChange={(e) => setValues((p) => ({ ...p, trackingType: e.target.value }))}
          >
            <option value="yes-no">Yes or No (Daily Confirmation)</option>
            <option value="measurable">Measurable Target (Numeric)</option>
          </select>
        </div>
      </div>

      {values.trackingType === 'measurable' && (
        <div className="field-row">
          <div className="field">
            <label htmlFor="h-target">Daily Target *</label>
            <input
              id="h-target"
              type="number"
              min={1}
              max={100000}
              value={values.targetValue}
              onChange={(e) => setValues((p) => ({ ...p, targetValue: e.target.value }))}
            />
            {err('targetValue') && <span className="field-error">{err('targetValue')}</span>}
          </div>
          <div className="field">
            <label htmlFor="h-unit">Unit *</label>
            <input
              id="h-unit"
              maxLength={30}
              placeholder="glasses, pages, minutes, ₱..."
              value={values.targetUnit}
              onChange={(e) => setValues((p) => ({ ...p, targetUnit: e.target.value }))}
            />
            {err('targetUnit') && <span className="field-error">{err('targetUnit')}</span>}
          </div>
        </div>
      )}

      <div className="field">
        <label htmlFor="h-desc">Habit Description *</label>
        <textarea
          id="h-desc"
          rows={3}
          maxLength={1000}
          placeholder="Why is this habit important to you?"
          value={values.description}
          onChange={(e) => setValues((p) => ({ ...p, description: e.target.value }))}
        />
        {err('description') && <span className="field-error">{err('description')}</span>}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="h-freq">Frequency *</label>
          <select
            id="h-freq"
            value={values.frequency}
            onChange={(e) => handleFrequencyChange(e.target.value)}
          >
            {HABIT_FREQUENCIES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="h-start">Start Date (optional)</label>
          <input
            id="h-start"
            type="date"
            value={values.startDate}
            onChange={(e) => setValues((p) => ({ ...p, startDate: e.target.value }))}
          />
        </div>
      </div>

      {needsDaySelection && (
        <div className="field">
          <span className="field-label">Scheduled Days</span>
          <div className="weekday-pills">
            {WEEKDAY_OPTIONS.map((d) => {
              const active = values.scheduledDays.includes(d.value);
              return (
                <button
                  key={d.value}
                  type="button"
                  aria-pressed={active}
                  className={`weekday-pill ${active ? 'active' : ''}`}
                  onClick={() => toggleDay(d.value)}
                >
                  {d.short}
                </button>
              );
            })}
          </div>
          {err('scheduledDays') && <span className="field-error">{err('scheduledDays')}</span>}
        </div>
      )}

      <DifficultyPicker
        kind="habit"
        value={values.difficulty}
        estimatedDifficulty={values.estimatedDifficulty}
        estimationFactors={estimationFactors}
        estimating={estimating}
        onEstimate={handleEstimate}
        onChange={(difficulty) => setValues((p) => ({ ...p, difficulty }))}
      />

      <div className="field-row">
        <div className="field">
          <label className="review-checkbox-row">
            <input
              type="checkbox"
              className="check"
              checked={values.reminderEnabled}
              onChange={(e) => setValues((p) => ({ ...p, reminderEnabled: e.target.checked }))}
            />
            <span>Enable daily reminder on scheduled days</span>
          </label>
        </div>
        {values.reminderEnabled && (
          <div className="field">
            <label htmlFor="h-rem-time">Reminder Time</label>
            <input
              id="h-rem-time"
              type="time"
              value={values.reminderTime}
              onChange={(e) => setValues((p) => ({ ...p, reminderTime: e.target.value }))}
            />
          </div>
        )}
      </div>

      <div className="field">
        <label htmlFor="h-notes">Personal Notes (optional)</label>
        <textarea
          id="h-notes"
          rows={2}
          maxLength={1000}
          placeholder="Triggers, cues, or helpful tips..."
          value={values.personalNotes}
          onChange={(e) => setValues((p) => ({ ...p, personalNotes: e.target.value }))}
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
