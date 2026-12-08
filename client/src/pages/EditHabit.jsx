import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getCategories, getHabit, updateHabit } from '../api/client.js';
import HabitForm from '../components/HabitForm.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import NotFound from './NotFound.jsx';

export default function EditHabit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [habit, setHabit] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [missing, setMissing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    setMissing(false);
    Promise.all([getHabit(id, {}, controller.signal), getCategories(controller.signal)])
      .then(([h, cats]) => {
        setHabit(h);
        setCategories(cats);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          if (err.status === 404 || err.status === 400) setMissing(true);
          else setLoadError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, reloadKey]);

  const handleSubmit = async (data) => {
    setSubmitting(true);
    setServerError('');
    setFieldErrors({});
    try {
      await updateHabit(id, data);
      navigate(`/habits/${id}`, { state: { message: 'Habit updated! Historical check-ins preserved.' } });
    } catch (err) {
      setServerError(err.message);
      setFieldErrors(err.fieldErrors || {});
      setSubmitting(false);
    }
  };

  if (loading) return <Loading text="Loading habit..." />;
  if (missing) return <NotFound message="This habit could not be found." />;
  if (loadError) return <ErrorMessage message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <section>
      <h1>Edit Habit</h1>
      <p className="muted small">Updating your schedule preserves all historical check-ins.</p>
      <HabitForm
        categories={categories}
        initialValues={habit}
        submitLabel="Save Changes"
        cancelTo={`/habits/${id}`}
        onSubmit={handleSubmit}
        submitting={submitting}
        serverError={serverError}
        serverFieldErrors={fieldErrors}
      />
    </section>
  );
}
