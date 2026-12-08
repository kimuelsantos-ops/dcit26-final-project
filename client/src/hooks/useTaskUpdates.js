import { useState } from 'react';
import { patchTask, setHabitLog } from '../api/client.js';

/** Manages completion toggles and status updates for a task or habit list. */
export function useTaskUpdates(today, setTasks, onUpdated) {
  const [busyId, setBusyId] = useState('');
  const [actionError, setActionError] = useState('');

  const patchLocal = (id, changes) =>
    setTasks((list) => list.map((t) => (t._id === id ? { ...t, ...changes } : t)));

  const handleToggle = async (task, checked) => {
    setBusyId(task._id);
    setActionError('');
    try {
      if (task.type === 'habit') {
        await setHabitLog({ task: task._id, date: today, completed: checked });
        patchLocal(task._id, { completedToday: checked, status: checked ? 'done' : 'in-progress' });
      } else {
        const updated = await patchTask(task._id, { status: checked ? 'done' : 'in-progress' });
        patchLocal(task._id, { status: updated.status });
      }
      onUpdated?.();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleStatusChange = async (task, status) => {
    setBusyId(task._id);
    setActionError('');
    try {
      const updated = await patchTask(task._id, { status });
      patchLocal(task._id, { status: updated.status });
      onUpdated?.();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId('');
    }
  };

  return { busyId, actionError, handleToggle, handleStatusChange };
}
