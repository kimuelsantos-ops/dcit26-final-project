const BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, status, fieldErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors || {};
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      ...options,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Cannot reach the server. Please check your connection and try again.', 0);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // No JSON body
  }

  if (!res.ok) {
    throw new ApiError(data?.message || 'Something went wrong', res.status, data?.errors);
  }
  return data;
}

function withQuery(path, params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, v);
  });
  const s = qs.toString();
  return s ? `${path}?${s}` : path;
}

const json = (method, body) => ({ method, body: JSON.stringify(body) });

// ---- Authentication ----
export const signUp = (data) => request('/auth/signup', json('POST', data));
export const logIn = (data) => request('/auth/login', json('POST', data));
export const logOut = () => request('/auth/logout', { method: 'POST' });
export const forgotPassword = (data) => request('/auth/forgot-password', json('POST', data));
export const resetPassword = (data) => request('/auth/reset-password', json('POST', data));
export const getCurrentUser = () => request('/auth/me');
export const updateCurrentUser = (data) => request('/auth/me', json('PATCH', data));
export const changePassword = (data) => request('/auth/password', json('PATCH', data));
export const getSessions = () => request('/auth/sessions');
export const revokeOtherSessions = () => request('/auth/sessions', { method: 'DELETE' });
export const exportMyData = () => request('/auth/export');
export const deleteAccount = () => request('/auth/me', { method: 'DELETE' });

// ---- Tasks (independent goal-oriented system) ----
export const getTasks = (params, signal) => request(withQuery('/tasks', params), { signal });
export const getTask = (id, params, signal) => request(withQuery(`/tasks/${id}`, params), { signal });
export const createTask = (data) => request('/tasks', json('POST', data));
export const updateTask = (id, data) => request(`/tasks/${id}`, json('PUT', data));
export const patchTask = (id, data) => request(`/tasks/${id}`, json('PATCH', data));
export const deleteTask = (id) => request(`/tasks/${id}`, { method: 'DELETE' });
export const estimateTaskDifficulty = (data) => request('/tasks/estimate-difficulty', json('POST', data));
export const completeTask = (id, data) => request(`/tasks/${id}/complete`, json('POST', data));
export const addSubtask = (taskId, title) => request(`/tasks/${taskId}/subtasks`, json('POST', { title }));
export const updateSubtask = (taskId, subId, data) => request(`/tasks/${taskId}/subtasks/${subId}`, json('PATCH', data));
export const deleteSubtask = (taskId, subId) => request(`/tasks/${taskId}/subtasks/${subId}`, { method: 'DELETE' });

// ---- Habits (independent consistency tracking system) ----
export const getHabits = (params, signal) => request(withQuery('/habits', params), { signal });
export const getHabit = (id, params, signal) => request(withQuery(`/habits/${id}`, params), { signal });
export const createHabit = (data) => request('/habits', json('POST', data));
export const updateHabit = (id, data) => request(`/habits/${id}`, json('PATCH', data));
export const deleteHabit = (id) => request(`/habits/${id}`, { method: 'DELETE' });
export const estimateHabitDifficulty = (data) => request('/habits/estimate-difficulty', json('POST', data));
export const checkInHabit = (id, data) => request(`/habits/${id}/check-in`, json('POST', data));
export const snoozeHabitReminder = (id, minutes = 60) =>
  request(`/habits/${id}/snooze`, json('POST', { minutes }));

// ---- Categories ----
export const getCategories = (signal) => request('/categories', { signal });
export const createCategory = (data) => request('/categories', json('POST', data));
export const updateCategory = (id, data) => request(`/categories/${id}`, json('PUT', data));
export const deleteCategory = (id) => request(`/categories/${id}`, { method: 'DELETE' });

// ---- Summary, Statistics & XP ----
export const getSummary = (params, signal) => request(withQuery('/summary', params), { signal });
export const getStatistics = (params, signal) => request(withQuery('/statistics', params), { signal });
export const getXpHistory = (params, signal) => request(withQuery('/xp/history', params), { signal });

// ---- Onboarding presets ----
export const getOnboardingPresets = (signal) => request('/onboarding/presets', { signal });
export const completeOnboarding = (data) => request('/onboarding/complete', json('POST', data));
