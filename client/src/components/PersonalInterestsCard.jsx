import { useState } from 'react';
import { updateCurrentUser } from '../api/client.js';
import { GROWTH_INTERESTS } from '../utils/badges.js';

/** Displays and lets the user edit their personal growth interests. */
export default function PersonalInterestsCard({ interests = [], onUpdated }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(interests);
  const [customTag, setCustomTag] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const startEditing = () => {
    setDraft(interests);
    setCustomTag('');
    setError('');
    setNotice('');
    setEditing(true);
  };

  const toggleInterest = (tag) => {
    setError('');
    setDraft((prev) => {
      const exists = prev.some((item) => item.toLowerCase() === tag.toLowerCase());
      if (exists) return prev.filter((item) => item.toLowerCase() !== tag.toLowerCase());
      if (prev.length >= 15) {
        setError('You can select up to 15 interests.');
        return prev;
      }
      return [...prev, tag];
    });
  };

  const addCustomInterest = (e) => {
    e.preventDefault();
    const trimmed = customTag.trim();
    if (trimmed.length < 2 || trimmed.length > 40) {
      setError('Custom interest must be between 2 and 40 characters.');
      return;
    }
    if (draft.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      setCustomTag('');
      return;
    }
    if (draft.length >= 15) {
      setError('You can select up to 15 interests.');
      return;
    }
    setError('');
    setDraft((prev) => [...prev, trimmed]);
    setCustomTag('');
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const result = await updateCurrentUser({ interests: draft });
      onUpdated(result.user);
      setEditing(false);
      setNotice('Personal interests updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const allOptions = Array.from(new Set([...GROWTH_INTERESTS, ...draft]));

  return (
    <section className="profile-section" aria-label="Personal growth interests">
      <div className="section-head">
        <div>
          <h2>Personal Growth Interests</h2>
          <p className="muted small">Focus areas that inspire your daily habits and goals.</p>
        </div>
        {!editing && (
          <button type="button" className="btn btn-outline btn-sm" onClick={startEditing}>
            Edit Interests
          </button>
        )}
      </div>

      {notice && <div className="alert alert-success">{notice}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {!editing ? (
        interests.length > 0 ? (
          <div className="interest-list">
            {interests.map((tag) => (
              <span key={tag} className="interest-chip">
                {tag}
              </span>
            ))}
          </div>
        ) : (
          <p className="muted small">
            No personal growth interests added yet. Click &ldquo;Edit Interests&rdquo; to pick what matters to you.
          </p>
        )
      ) : (
        <div className="interests-editor">
          <div className="interest-picker">
            {allOptions.map((tag) => {
              const selected = draft.some((item) => item.toLowerCase() === tag.toLowerCase());
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={selected}
                  className={`interest-toggle ${selected ? 'is-selected' : ''}`}
                  onClick={() => toggleInterest(tag)}
                >
                  {selected ? '✓ ' : '+ '}
                  {tag}
                </button>
              );
            })}
          </div>

          <form className="inline-input-row interest-custom-form" onSubmit={addCustomInterest}>
            <input
              value={customTag}
              maxLength={40}
              placeholder="Add custom interest (e.g. Public Speaking)"
              onChange={(e) => setCustomTag(e.target.value)}
            />
            <button type="submit" className="btn btn-outline btn-sm">
              Add
            </button>
          </form>

          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => setEditing(false)} disabled={saving}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save Interests'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
