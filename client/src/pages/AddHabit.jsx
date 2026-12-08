import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createHabit, getCategories } from '../api/client.js';
import HabitForm from '../components/HabitForm.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function AddHabit() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    getCategories(controller.signal)
      .then(setCategories)
      .catch((err) => {
        if (err.name !== 'AbortError') setLoadError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey]);

  const handleSubmit = async (data) => {
    setSubmitting(true);
    setServerError('');
    setFieldErrors({});
    try {
      const created = await createHabit(data);
      navigate(`/habits/${created._id}`, { state: { message: 'Habit created!' } });
    } catch (err) {
      setServerError(err.message);
      setFieldErrors(err.fieldErrors || {});
      setSubmitting(false);
    }
  };

  if (loading) return <Loading text="Loading..." />;
  if (loadError) return <ErrorMessage message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />;
  if (categories.length === 0) {
    return (
      <EmptyState
        title="No categories yet"
        message="Create at least one category before adding a habit."
        actionTo="/categories"
        actionLabel="Go to Categories"
      />
    );
  }

  return (
    <section>
      <h1>Add Habit</h1>
      <p className="muted small">Build consistency with scheduled daily or weekly routines.</p>
      <HabitForm
        categories={categories}
        submitLabel="Save Habit"
        onSubmit={handleSubmit}
        submitting={submitting}
        serverError={serverError}
        serverFieldErrors={fieldErrors}
      />
    </section>
  );
}
