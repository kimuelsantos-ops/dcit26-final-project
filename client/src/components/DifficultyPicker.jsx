import { DIFFICULTIES } from '../utils/constants.js';

/** 5-level tactile difficulty selector with optional auto-estimated suggestion indicator. */
export default function DifficultyPicker({
  value,
  onChange,
  kind = 'task',
  estimatedDifficulty = '',
  estimationFactors = [],
  estimating = false,
  onEstimate,
  label = 'Difficulty Level',
}) {
  return (
    <div className="field">
      <div className="field-head-row">
        <span className="field-label">{label}</span>
        {onEstimate && (
          <button type="button" className="estimate-btn" onClick={onEstimate} disabled={estimating}>
            {estimating ? 'Estimating...' : 'Auto-estimate difficulty'}
          </button>
        )}
      </div>
      {estimatedDifficulty && (
        <div className="estimate-banner">
          <span>
            Suggested: <strong>{DIFFICULTIES.find((d) => d.value === estimatedDifficulty)?.label}</strong>
            {' '}(you can adjust this below)
          </span>
          {estimationFactors.length > 0 && (
            <span className="muted small"> &middot; {estimationFactors.join(' · ')}</span>
          )}
        </div>
      )}
      <div className="difficulty-grid difficulty-grid-5" role="radiogroup" aria-label={label}>
        {DIFFICULTIES.map((d) => {
          const active = value === d.value;
          const xp = kind === 'habit' ? d.habitXp : d.taskXp;
          return (
            <button
              key={d.value}
              type="button"
              role="radio"
              aria-checked={active}
              className={`diff-option diff-${d.value} ${active ? 'is-active' : ''}`}
              onClick={() => onChange(d.value)}
            >
              <strong>{d.label}</strong>
              <span className="diff-xp">+{xp} XP</span>
              <span className="diff-hint">{d.hint}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
