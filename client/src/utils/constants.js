export const TYPES = [
  { value: 'task', label: 'Task' },
  { value: 'habit', label: 'Habit' },
];

export const STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'overdue', label: 'Overdue' },
];

export const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const DIFFICULTIES = [
  { value: 'very-easy', label: 'Very Easy', taskXp: 5, habitXp: 2, hint: 'Minimal effort' },
  { value: 'easy', label: 'Easy', taskXp: 10, habitXp: 4, hint: 'Quick & light' },
  { value: 'moderate', label: 'Moderate', taskXp: 20, habitXp: 6, hint: 'Steady focus' },
  { value: 'hard', label: 'Hard', taskXp: 35, habitXp: 8, hint: 'High effort' },
  { value: 'very-hard', label: 'Very Hard', taskXp: 50, habitXp: 10, hint: 'Major challenge' },
];

export const ACTUAL_DURATIONS = [
  'Less than 15 minutes',
  '15–30 minutes',
  '30–60 minutes',
  '1–2 hours',
  '2–4 hours',
  'More than 4 hours',
];

export const HABIT_FREQUENCIES = [
  { value: 'every-day', label: 'Every Day' },
  { value: 'weekdays', label: 'Weekdays Only' },
  { value: 'weekends', label: 'Weekends Only' },
  { value: '3-times-week', label: '3 Times a Week' },
  { value: '4-times-week', label: '4 Times a Week' },
  { value: '5-times-week', label: '5 Times a Week' },
  { value: 'custom', label: 'Custom Schedule' },
];

export const WEEKDAY_OPTIONS = [
  { value: 0, short: 'Sun', label: 'Sunday' },
  { value: 1, short: 'Mon', label: 'Monday' },
  { value: 2, short: 'Tue', label: 'Tuesday' },
  { value: 3, short: 'Wed', label: 'Wednesday' },
  { value: 4, short: 'Thu', label: 'Thursday' },
  { value: 5, short: 'Fri', label: 'Friday' },
  { value: 6, short: 'Sat', label: 'Saturday' },
];

export const EXPERIENCE_LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export function difficultyInfo(value, kind = 'task') {
  const normalized = value === 'done' ? 'moderate' : value;
  const found = DIFFICULTIES.find((d) => d.value === normalized) || DIFFICULTIES[2];
  return {
    ...found,
    xp: kind === 'habit' ? found.habitXp : found.taskXp,
  };
}

export function labelOf(list, value) {
  const found = list.find((o) => o.value === value);
  return found ? found.label : value;
}

export function daysForFrequency(frequency, customDays = []) {
  switch (frequency) {
    case 'every-day':
      return [0, 1, 2, 3, 4, 5, 6];
    case 'weekdays':
      return [1, 2, 3, 4, 5];
    case 'weekends':
      return [0, 6];
    default: {
      const cleaned = Array.from(new Set((customDays || []).map(Number))).sort((a, b) => a - b);
      if (cleaned.length > 0) return cleaned;
      if (frequency === '3-times-week') return [1, 3, 5];
      if (frequency === '4-times-week') return [1, 2, 4, 6];
      if (frequency === '5-times-week') return [1, 2, 3, 4, 5];
      return [0, 1, 2, 3, 4, 5, 6];
    }
  }
}
