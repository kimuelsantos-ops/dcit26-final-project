import { useState } from 'react';
import { ACTUAL_DURATIONS, DIFFICULTIES, difficultyInfo } from '../utils/constants.js';

function resizeEvidence(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 720;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Could not read the selected image.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not load the selected image.'));
    reader.readAsDataURL(file);
  });
}

/** 6-question Task Completion Review modal required before marking any task Completed. */
export default function CompletionConfirmModal({ task, busy, onConfirm, onCancel }) {
  const [confirmed, setConfirmed] = useState(true);
  const [durationPreset, setDurationPreset] = useState('15–30 minutes');
  const [customDuration, setCustomDuration] = useState('');
  const [actualDifficulty, setActualDifficulty] = useState(task?.difficulty || 'moderate');
  const [satisfaction, setSatisfaction] = useState(5);
  const [completionNote, setCompletionNote] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [localError, setLocalError] = useState('');

  if (!task) return null;

  const diff = difficultyInfo(task.difficulty, 'task');
  const hasIncompleteSubtasks = (task.totalSubtasks || 0) > 0 && task.completedSubtasks < task.totalSubtasks;

  const handleEvidenceChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError('');
    try {
      setEvidenceUrl(await resizeEvidence(file));
    } catch (err) {
      setLocalError(err.message);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!confirmed) {
      setLocalError('Please confirm that you finished this task before claiming your reward.');
      return;
    }
    const actualDuration = durationPreset === 'custom' ? customDuration.trim() : durationPreset;
    if (!actualDuration) {
      setLocalError('Please enter how much time you actually spent.');
      return;
    }
    setLocalError('');
    onConfirm({
      actualDuration,
      actualDifficulty,
      satisfaction,
      completionNote: completionNote.trim(),
      evidenceUrl,
    });
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="complete-confirm-title">
      <form className="dialog dialog-lg reflect-dialog" onSubmit={handleSubmit}>
        <div className="reflect-header">
          <span className="reflect-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="8" y="2" width="8" height="4" rx="1" />
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <path d="m9 14 2 2 4-4" />
            </svg>
          </span>
          <h3 id="complete-confirm-title">Task Completion Review</h3>
          <p className="muted small">Take a moment to reflect on what you&apos;ve accomplished.</p>
        </div>

        <div className="reflect-item-banner">
          <strong>Task: {task.title}</strong>
          <span className={`chip chip-diff-${diff.value}`}>
            {diff.label} &middot; +{diff.xp} XP
          </span>
        </div>

        {hasIncompleteSubtasks && (
          <div className="alert alert-error">
            Note: {task.completedSubtasks} of {task.totalSubtasks} subtasks are checked off.
          </div>
        )}

        {localError && <div className="alert alert-error">{localError}</div>}

        <div className="review-field">
          <label className="review-checkbox-row">
            <input
              type="checkbox"
              className="check"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              disabled={busy}
            />
            <span>
              <strong>1. Did you successfully complete this task?</strong>
              <span className="muted small block">Make sure you&apos;ve finished the activity before claiming your reward.</span>
            </span>
          </label>
        </div>

        <div className="field">
          <label htmlFor="review-duration">2. How much time did you actually spend?</label>
          <select
            id="review-duration"
            value={durationPreset}
            onChange={(e) => setDurationPreset(e.target.value)}
            disabled={busy}
          >
            {ACTUAL_DURATIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
            <option value="custom">Custom duration...</option>
          </select>
          {durationPreset === 'custom' && (
            <input
              className="mt-sm"
              value={customDuration}
              maxLength={60}
              placeholder="e.g. 45 minutes"
              onChange={(e) => setCustomDuration(e.target.value)}
              disabled={busy}
            />
          )}
        </div>

        <div className="field">
          <label htmlFor="review-difficulty">3. How difficult was the task compared to the estimate?</label>
          <select
            id="review-difficulty"
            value={actualDifficulty}
            onChange={(e) => setActualDifficulty(e.target.value)}
            disabled={busy}
          >
            {DIFFICULTIES.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <span className="field-label">4. How satisfied are you with your accomplishment?</span>
          <div className="satisfaction-row" role="radiogroup" aria-label="Satisfaction rating">
            {[1, 2, 3, 4, 5].map((score) => (
              <button
                key={score}
                type="button"
                role="radio"
                aria-checked={satisfaction === score}
                className={`sat-btn ${satisfaction >= score ? 'is-active' : ''}`}
                onClick={() => setSatisfaction(score)}
                disabled={busy}
              >
                ★
              </button>
            ))}
            <span className="muted small">{satisfaction}/5</span>
          </div>
        </div>

        <div className="field">
          <label htmlFor="completion-note">5. What did you accomplish or learn? (Optional)</label>
          <textarea
            id="completion-note"
            rows={2}
            maxLength={500}
            placeholder="What did you accomplish? What did you learn?"
            value={completionNote}
            onChange={(e) => setCompletionNote(e.target.value)}
            disabled={busy}
          />
        </div>

        <div className="field">
          <label htmlFor="evidence-upload">6. Upload a photo or screenshot as evidence (Optional)</label>
          <input id="evidence-upload" type="file" accept="image/*" onChange={handleEvidenceChange} disabled={busy} />
          {evidenceUrl && (
            <div className="evidence-preview">
              <img src={evidenceUrl} alt="Completion evidence" />
              <button type="button" className="btn-link-danger" onClick={() => setEvidenceUrl('')}>
                Remove image
              </button>
            </div>
          )}
        </div>

        <div className="dialog-actions">
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy || !confirmed}>
            {busy ? 'Completing...' : 'Confirm completion'}
          </button>
        </div>
      </form>
    </div>
  );
}
