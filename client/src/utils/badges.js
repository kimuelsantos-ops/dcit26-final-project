export const GROWTH_INTERESTS = [
  'Health & Fitness',
  'Education & Learning',
  'Productivity',
  'Self-Care',
  'Finance',
  'Personal Development',
  'Career Development',
  'Creativity',
  'Relationships',
  'Mindfulness',
  'Coding & Tech',
  'Reading',
];

export const PRESET_AVATARS = [
  { id: 'sunrise', label: 'Sunrise Peak', glyph: '☀', bg1: '#f59e0b', bg2: '#ea580c' },
  { id: 'ocean', label: 'Ocean Focus', glyph: '〰', bg1: '#06b6d4', bg2: '#2563eb' },
  { id: 'forest', label: 'Mindful Leaf', glyph: '✿', bg1: '#22c55e', bg2: '#0d9488' },
  { id: 'indigo', label: 'Night Scholar', glyph: '★', bg1: '#6366f1', bg2: '#4338ca' },
  { id: 'berry', label: 'Creative Spark', glyph: '◈', bg1: '#ec4899', bg2: '#9333ea' },
  { id: 'flame', label: 'Streak Flame', glyph: '▲', bg1: '#f43f5e', bg2: '#e11d48' },
];

export const BADGES = [
  {
    id: 'first-steps',
    title: 'First Steps',
    description: 'Complete 5 tasks or daily habit check-offs.',
    glyph: '★',
    accent: '#4f46e5',
    metric: 'tasksCompleted',
    target: 5,
  },
  {
    id: 'productivity-pro',
    title: 'Productivity Pro',
    description: 'Complete 10 tasks or daily habit check-offs.',
    glyph: '⚡',
    accent: '#2563eb',
    metric: 'tasksCompleted',
    target: 10,
  },
  {
    id: 'consistency-master',
    title: 'Consistency Master',
    description: 'Complete 25 tasks or daily habit check-offs.',
    glyph: '◆',
    accent: '#9333ea',
    metric: 'tasksCompleted',
    target: 25,
  },
  {
    id: 'habit-hero',
    title: 'Habit Hero',
    description: 'Complete 50 tasks or daily habit check-offs.',
    glyph: '♛',
    accent: '#059669',
    metric: 'tasksCompleted',
    target: 50,
  },
  {
    id: 'taskify-legend',
    title: 'Taskify Legend',
    description: 'Complete 100 tasks or daily habit check-offs.',
    glyph: '🏆',
    accent: '#db2777',
    metric: 'tasksCompleted',
    target: 100,
  },
  {
    id: 'spark-starter',
    title: 'Spark Starter',
    description: 'Reach a 3-day activity streak.',
    glyph: '🔥',
    accent: '#d97706',
    metric: 'longestStreak',
    target: 3,
  },
  {
    id: 'week-warrior',
    title: 'Week Warrior',
    description: 'Reach a 7-day activity streak.',
    glyph: '☀',
    accent: '#ea580c',
    metric: 'longestStreak',
    target: 7,
  },
  {
    id: 'habit-builder',
    title: 'Habit Builder',
    description: 'Keep 3 or more active habits in your routine.',
    glyph: '✿',
    accent: '#16a34a',
    metric: 'activeHabits',
    target: 3,
  },
  {
    id: 'challenge-seeker',
    title: 'Challenge Seeker',
    description: 'Complete 3 Hard tasks or habits.',
    glyph: '▲',
    accent: '#e11d48',
    metric: 'hardCompleted',
    target: 3,
  },
  {
    id: 'rising-star',
    title: 'Rising Star',
    description: 'Reach Level 3 through earned XP.',
    glyph: '✦',
    accent: '#0d9488',
    metric: 'level',
    target: 3,
  },
];

export function evaluateBadges(summary) {
  const stats = {
    tasksCompleted: summary?.tasksCompleted ?? 0,
    longestStreak: Math.max(summary?.longestStreak ?? 0, summary?.dayStreak ?? 0),
    activeHabits: summary?.activeHabits ?? 0,
    hardCompleted: summary?.hardCompleted ?? 0,
    level: summary?.level ?? summary?.levelProgress?.level ?? 1,
  };

  const all = BADGES.map((badge) => {
    const current = stats[badge.metric] ?? 0;
    const unlocked = current >= badge.target;
    const clamped = Math.min(current, badge.target);
    return {
      ...badge,
      current: clamped,
      unlocked,
      percent: Math.round((clamped / badge.target) * 100),
    };
  });

  return {
    all,
    unlocked: all.filter((b) => b.unlocked),
    locked: all.filter((b) => !b.unlocked),
  };
}
