import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getCategories, getTask, updateTask } from '../api/client.js';
import TaskForm from '../components/TaskForm.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import NotFound from './NotFound.jsx';

export default function EditTask() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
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
    Promise.all([getTask(id, {}, controller.signal), getCategories(controller.signal)])
      .then(([t, cats]) => {
        setTask(t);
        setCategories(cats);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        if (err.status === 404 || err.status === 400) setMissing(true);
        else setLoadError(err.message);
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
      await updateTask(id, data);
      navigate(`/tasks/${id}`, { state: { message: 'Changes saved!' } });
    } catch (err) {
      setServerError(err.message);
      setFieldErrors(err.fieldErrors || {});
      setSubmitting(false);
    }
  };

  if (loading) return <Loading text="Loading..." />;
  if (missing) return <NotFound message="The item to edit could not be found." />;
  if (loadError) return <ErrorMessage message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <section>
      <h1>Edit Task</h1>
      <TaskForm
        categories={categories}
        initialValues={task}
        showStatus
        submitLabel="Save Changes"
        cancelTo={`/tasks/${id}`}
        onSubmit={handleSubmit}
        submitting={submitting}
        serverError={serverError}
        serverFieldErrors={fieldErrors}
      />
    </section>
  );
}
