import { useEffect, useState } from 'react';
import { completeOnboarding, getOnboardingPresets } from '../api/client.js';
import { TYPES, difficultyInfo } from '../utils/constants.js';
import DifficultyPicker from '../components/DifficultyPicker.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

// Deterministic scatter offsets so bubbles feel organic rather than a rigid grid
const SCATTER_OFFSETS = [-10, 8, -4, 12, -8, 6, -12, 10, -6, 4, -9, 11, -3, 7, -7];

function BubbleCloud({ items, selectedKeys, categoryColorMap, onToggle }) {
  return (
    <div className="bubble-cloud">
      {items.map((item, idx) => {
        const selected = selectedKeys.includes(item.key);
        const color = categoryColorMap.get(item.categoryName) || '#4f46e5';
        const diff = difficultyInfo(item.difficulty);
        const offsetY = SCATTER_OFFSETS[idx % SCATTER_OFFSETS.length];

        return (
          <button
            key={item.key}
            type="button"
            aria-pressed={selected}
            onClick={() => onToggle(item.key)}
            className={`bubble bubble-${item.size || 'md'} ${selected ? 'is-selected' : ''}`}
            style={{
              '--bubble-color': color,
              '--bubble-y': `${offsetY}px`,
            }}
          >
            <span className="bubble-top">
              <span className="bubble-dot" aria-hidden="true">
                {selected ? '✓' : ''}
              </span>
              <span className="bubble-cat">{item.categoryName}</span>
            </span>
            <span className="bubble-title">{item.title}</span>
            <span className="bubble-meta">
              {diff.label} &middot; +{diff.xp} XP
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Post-signup onboarding page with scattered preset bubbles and custom item creation. */
export default function Onboarding({ onCompleted }) {
  const [categories, setCategories] = useState([]);
  const [habits, setHabits] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedKeys, setSelectedKeys] = useState([]);
  const [customItems, setCustomItems] = useState([]);
  const [customForm, setCustomForm] = useState({
    title: '',
    type: 'habit',
    category: '',
    difficulty: 'moderate',
  });
  const [customError, setCustomError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    getOnboardingPresets(controller.signal)
      .then((data) => {
        setCategories(data.categories || []);
        setHabits(data.habits || []);
        setTasks(data.tasks || []);
        if (data.categories?.length && !customForm.category) {
          setCustomForm((prev) => ({ ...prev, category: data.categories[0]._id }));
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setLoadError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey]);

  const categoryColorMap = new Map(categories.map((c) => [c.name, c.color]));
  const categoryById = new Map(categories.map((c) => [c._id, c]));

  const toggleKey = (key) => {
    setSelectedKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleAddCustom = (e) => {
    e.preventDefault();
    const title = customForm.title.trim();
    if (title.length < 3 || title.length > 100) {
      setCustomError('Title must be between 3 and 100 characters.');
      return;
    }
    if (!customForm.category) {
      setCustomError('Please select a category.');
      return;
    }
    setCustomError('');
    setCustomItems((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        type: customForm.type,
        category: customForm.category,
        difficulty: customForm.difficulty,
      },
    ]);
    setCustomForm((prev) => ({ ...prev, title: '' }));
  };

  const removeCustom = (id) => {
    setCustomItems((prev) => prev.filter((item) => item.id !== id));
  };

  const finishOnboarding = async (skip = false) => {
    setSubmitting(true);
    setSubmitError('');
    try {
      const payload = skip
        ? { selectedKeys: [], customItems: [] }
        : {
            selectedKeys,
            customItems: customItems.map(({ title, type, category, difficulty }) => ({
              title,
              type,
              category,
              difficulty,
            })),
          };
      const result = await completeOnboarding(payload);
      onCompleted(result.user, result.createdCount);
    } catch (err) {
      setSubmitError(err.message);
      setSubmitting(false);
    }
  };

  if (loading) return <Loading text="Preparing your starter habits and tasks..." />;
  if (loadError) return <ErrorMessage message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />;

  const selectedHabitCount =
    selectedKeys.filter((k) => k.startsWith('habit-')).length + customItems.filter((i) => i.type === 'habit').length;
  const selectedTaskCount =
    selectedKeys.filter((k) => k.startsWith('task-')).length + customItems.filter((i) => i.type === 'task').length;
  const totalSelected = selectedHabitCount + selectedTaskCount;

  return (
    <section className="onboarding-page">
      <header className="onboarding-hero">
        <p className="eyebrow">PERSONALIZE YOUR WORKSPACE</p>
        <h1>Pick your starter habits &amp; tasks</h1>
        <p className="muted">
          Tap any bubbles that fit your routine. Larger bubbles reflect bigger XP rewards, or add your own below and
          rate how challenging it is.
        </p>
      </header>

      <section className="onboarding-section" aria-label="Default habits">
        <div className="section-head">
          <div>
            <h2>Daily Habits</h2>
            <p className="muted small">Build daily consistency one check-off at a time.</p>
          </div>
          <span className="chip chip-habit">{selectedHabitCount} selected</span>
        </div>
        <BubbleCloud
          items={habits}
          selectedKeys={selectedKeys}
          categoryColorMap={categoryColorMap}
          onToggle={toggleKey}
        />
      </section>

      <section className="onboarding-section" aria-label="Default tasks">
        <div className="section-head">
          <div>
            <h2>Starter Tasks</h2>
            <p className="muted small">Goals and to-dos ready to jump straight into In Progress.</p>
          </div>
          <span className="chip chip-task">{selectedTaskCount} selected</span>
        </div>
        <BubbleCloud
          items={tasks}
          selectedKeys={selectedKeys}
          categoryColorMap={categoryColorMap}
          onToggle={toggleKey}
        />
      </section>

      <section className="onboarding-section custom-builder" aria-label="Add custom habit or task">
        <div className="section-head">
          <div>
            <h2>Add Your Own Custom Habit or Task</h2>
            <p className="muted small">Create something personal and assess how difficult it will be.</p>
          </div>
        </div>

        <form className="custom-form" onSubmit={handleAddCustom} noValidate>
          {customError && (
            <div className="alert alert-error" role="alert">
              {customError}
            </div>
          )}
          <div className="field">
            <label htmlFor="custom-title">Title</label>
            <input
              id="custom-title"
              value={customForm.title}
              maxLength={100}
              placeholder="e.g. Practice guitar for 20 minutes"
              onChange={(e) => setCustomForm((prev) => ({ ...prev, title: e.target.value }))}
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="custom-type">Type</label>
              <select
                id="custom-type"
                value={customForm.type}
                onChange={(e) => setCustomForm((prev) => ({ ...prev, type: e.target.value }))}
              >
                {TYPES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="custom-category">Category</label>
              <select
                id="custom-category"
                value={customForm.category}
                onChange={(e) => setCustomForm((prev) => ({ ...prev, category: e.target.value }))}
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DifficultyPicker
            value={customForm.difficulty}
            onChange={(difficulty) => setCustomForm((prev) => ({ ...prev, difficulty }))}
          />

          <div className="form-actions">
            <button type="submit" className="btn btn-outline">
              + Add Custom Item
            </button>
          </div>
        </form>

        {customItems.length > 0 && (
          <div className="custom-list">
            <p className="muted small">Your custom items ({customItems.length}):</p>
            <div className="bubble-cloud custom-cloud">
              {customItems.map((item) => {
                const cat = categoryById.get(item.category);
                const diff = difficultyInfo(item.difficulty);
                return (
                  <div
                    key={item.id}
                    className="bubble bubble-md is-selected custom-bubble"
                    style={{ '--bubble-color': cat?.color || '#4f46e5' }}
                  >
                    <span className="bubble-top">
                      <span className="bubble-cat">
                        {item.type === 'habit' ? 'Habit' : 'Task'} &middot; {cat?.name || 'Category'}
                      </span>
                      <button
                        type="button"
                        className="bubble-remove"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => removeCustom(item.id)}
                      >
                        &times;
                      </button>
                    </span>
                    <span className="bubble-title">{item.title}</span>
                    <span className="bubble-meta">
                      {diff.label} &middot; +{diff.xp} XP
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {submitError && (
        <div className="alert alert-error" role="alert">
          {submitError}
        </div>
      )}

      <footer className="onboarding-bar">
        <div className="onboarding-summary">
          <strong>
            {totalSelected} {totalSelected === 1 ? 'item' : 'items'} selected
          </strong>
          <span className="muted small">
            {selectedHabitCount} habits &middot; {selectedTaskCount} tasks
          </span>
        </div>
        <div className="onboarding-actions">
          <button type="button" className="btn btn-outline" disabled={submitting} onClick={() => finishOnboarding(true)}>
            Skip for now
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={submitting}
            onClick={() => finishOnboarding(false)}
          >
            {submitting ? 'Setting up...' : 'Start My Dashboard →'}
          </button>
        </div>
      </footer>
    </section>
  );
}
