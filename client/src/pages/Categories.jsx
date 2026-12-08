import { useEffect, useState } from 'react';
import { createCategory, deleteCategory, getCategories, updateCategory } from '../api/client.js';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

const DEFAULT_COLOR = '#4f46e5';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState({ name: '', color: DEFAULT_COLOR });
  const [editingId, setEditingId] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getCategories(controller.signal)
      .then(setCategories)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey]);

  const resetForm = () => {
    setForm({ name: '', color: DEFAULT_COLOR });
    setEditingId('');
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    if (name.length < 2) {
      setFormError('Category name must be at least 2 characters');
      return;
    }
    setSaving(true);
    setFormError('');
    setMessage('');
    try {
      if (editingId) {
        await updateCategory(editingId, { name, color: form.color });
        setMessage('Category updated');
      } else {
        await createCategory({ name, color: form.color });
        setMessage('Category added');
      }
      resetForm();
      setReloadKey((k) => k + 1);
    } catch (err) {
      setFormError(err.fieldErrors?.name || err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (c) => {
    setEditingId(c._id);
    setForm({ name: c.name, color: c.color });
    setFormError('');
    setMessage('');
  };

  const confirmDelete = async () => {
    setSaving(true);
    try {
      await deleteCategory(toDelete._id);
      setMessage('Category deleted');
      setReloadKey((k) => k + 1);
    } catch (err) {
      setMessage('');
      setFormError(err.message);
    } finally {
      setToDelete(null);
      setSaving(false);
    }
  };

  return (
    <section>
      <h1>Categories</h1>
      <p className="muted">Organize the categories for your tasks and habits.</p>

      <form className="form cat-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert alert-error" role="alert">
            {formError}
          </div>
        )}
        {message && <div className="alert alert-success">{message}</div>}
        <div className="cat-form-row">
          <div className="field">
            <label htmlFor="cat-name">{editingId ? 'Edit category' : 'New category'}</label>
            <input id="cat-name" value={form.name} maxLength={30} placeholder="e.g. School" onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="cat-color">Color</label>
            <input id="cat-color" type="color" className="color-input" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
          </div>
        </div>
        <div className="form-actions">
          {editingId && (
            <button type="button" className="btn btn-outline" onClick={resetForm}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Category'}
          </button>
        </div>
      </form>

      {loading && <Loading text="Loading categories..." />}
      {!loading && error && <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />}
      {!loading && !error && categories.length === 0 && (
        <EmptyState title="No categories yet" message="Add your first category using the form above." />
      )}

      {!loading && !error && categories.length > 0 && (
        <ul className="cat-list">
          {categories.map((c) => (
            <li key={c._id} className="cat-item">
              <span className="dot dot-lg" style={{ background: c.color }} />
              <div className="cat-info">
                <strong>{c.name}</strong>
                <span className="muted small">
                  {c.itemCount} item{c.itemCount === 1 ? '' : 's'}
                </span>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => startEdit(c)}>
                Edit
              </button>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setToDelete(c)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={`Delete "${toDelete?.name}"?`}
        message="You can only delete a category when it has no remaining tasks or habits."
        busy={saving}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
