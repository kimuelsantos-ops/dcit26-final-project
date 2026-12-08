const Category = require('../models/Category');
const { TASK_XP, HABIT_XP } = require('../utils/xp');

const DEFAULT_CATEGORIES = [
  { name: 'Education', color: '#2563eb' },
  { name: 'Health & Fitness', color: '#16a34a' },
  { name: 'Productivity', color: '#9333ea' },
  { name: 'Finance', color: '#ca8a04' },
  { name: 'Personal Development', color: '#ea580c' },
  { name: 'Career', color: '#4f46e5' },
  { name: 'Creativity', color: '#0d9488' },
  { name: 'Household', color: '#0891b2' },
  { name: 'Relationships', color: '#e11d48' },
  { name: 'Other', color: '#64748b' },
];

const DEFAULT_HABITS = [
  { key: 'habit-1', title: 'Drink 8 Glasses of Water', categoryName: 'Health & Fitness', difficulty: 'very-easy', trackingType: 'measurable', targetValue: 8, targetUnit: 'glasses', frequency: 'every-day', scheduledDays: [0,1,2,3,4,5,6], size: 'lg' },
  { key: 'habit-2', title: 'Read 10 Pages of a Book', categoryName: 'Education', difficulty: 'easy', trackingType: 'measurable', targetValue: 10, targetUnit: 'pages', frequency: 'every-day', scheduledDays: [0,1,2,3,4,5,6], size: 'md' },
  { key: 'habit-3', title: 'Go for a Morning Walk', categoryName: 'Health & Fitness', difficulty: 'easy', trackingType: 'yes-no', targetValue: 1, targetUnit: 'session', frequency: 'every-day', scheduledDays: [0,1,2,3,4,5,6], size: 'md' },
  { key: 'habit-4', title: 'Write in a Daily Journal', categoryName: 'Personal Development', difficulty: 'easy', trackingType: 'yes-no', targetValue: 1, targetUnit: 'entry', frequency: 'every-day', scheduledDays: [0,1,2,3,4,5,6], size: 'sm' },
  { key: 'habit-5', title: 'Study for 30 Minutes', categoryName: 'Education', difficulty: 'moderate', trackingType: 'measurable', targetValue: 30, targetUnit: 'minutes', frequency: 'weekdays', scheduledDays: [1,2,3,4,5], size: 'lg' },
  { key: 'habit-6', title: 'Exercise for 30 Minutes', categoryName: 'Health & Fitness', difficulty: 'hard', trackingType: 'measurable', targetValue: 30, targetUnit: 'minutes', frequency: '3-times-week', scheduledDays: [1,3,5], size: 'lg' },
  { key: 'habit-7', title: 'Make Your Bed Every Morning', categoryName: 'Household', difficulty: 'very-easy', trackingType: 'yes-no', targetValue: 1, targetUnit: 'time', frequency: 'every-day', scheduledDays: [0,1,2,3,4,5,6], size: 'sm' },
  { key: 'habit-8', title: 'Meditate for 10 Minutes', categoryName: 'Personal Development', difficulty: 'easy', trackingType: 'measurable', targetValue: 10, targetUnit: 'minutes', frequency: 'every-day', scheduledDays: [0,1,2,3,4,5,6], size: 'md' },
  { key: 'habit-9', title: 'Practice a New Skill', categoryName: 'Personal Development', difficulty: 'hard', trackingType: 'measurable', targetValue: 30, targetUnit: 'minutes', frequency: '4-times-week', scheduledDays: [1,2,4,6], size: 'md' },
  { key: 'habit-10', title: 'Save a Portion of Your Allowance', categoryName: 'Finance', difficulty: 'moderate', trackingType: 'measurable', targetValue: 50, targetUnit: '₱', frequency: 'every-day', scheduledDays: [0,1,2,3,4,5,6], size: 'lg' },
  { key: 'habit-11', title: 'Eat Fruits and Vegetables', categoryName: 'Health & Fitness', difficulty: 'easy', trackingType: 'yes-no', targetValue: 1, targetUnit: 'serving', frequency: 'every-day', scheduledDays: [0,1,2,3,4,5,6], size: 'md' },
  { key: 'habit-12', title: "Plan Tomorrow's Activities", categoryName: 'Productivity', difficulty: 'moderate', trackingType: 'yes-no', targetValue: 1, targetUnit: 'plan', frequency: 'every-day', scheduledDays: [0,1,2,3,4,5,6], size: 'sm' },
  { key: 'habit-13', title: 'Learn 5 New Vocabulary Words', categoryName: 'Education', difficulty: 'moderate', trackingType: 'measurable', targetValue: 5, targetUnit: 'words', frequency: 'weekdays', scheduledDays: [1,2,3,4,5], size: 'md' },
  { key: 'habit-14', title: 'Spend Time Outdoors', categoryName: 'Health & Fitness', difficulty: 'very-easy', trackingType: 'yes-no', targetValue: 1, targetUnit: 'session', frequency: 'every-day', scheduledDays: [0,1,2,3,4,5,6], size: 'sm' },
  { key: 'habit-15', title: 'Practice Coding', categoryName: 'Career', difficulty: 'very-hard', trackingType: 'measurable', targetValue: 45, targetUnit: 'minutes', frequency: '5-times-week', scheduledDays: [1,2,3,4,5], size: 'lg' },
];

const DEFAULT_TASKS = [
  { key: 'task-1', title: 'Clean and Organize My Bedroom', categoryName: 'Household', difficulty: 'moderate', priority: 'medium', estimatedDuration: 45, size: 'lg' },
  { key: 'task-2', title: 'Finish a School Assignment', categoryName: 'Education', difficulty: 'moderate', priority: 'high', estimatedDuration: 60, size: 'md' },
  { key: 'task-3', title: 'Create a Monthly Budget', categoryName: 'Finance', difficulty: 'moderate', priority: 'high', estimatedDuration: 45, size: 'md' },
  { key: 'task-4', title: 'Prepare a Healthy Meal', categoryName: 'Health & Fitness', difficulty: 'easy', priority: 'medium', estimatedDuration: 30, size: 'sm' },
  { key: 'task-5', title: 'Organize School Notes', categoryName: 'Education', difficulty: 'easy', priority: 'low', estimatedDuration: 25, size: 'sm' },
  { key: 'task-6', title: 'Create or Update My Resume', categoryName: 'Career', difficulty: 'hard', priority: 'high', estimatedDuration: 90, size: 'lg' },
  { key: 'task-7', title: 'Organize My Wardrobe', categoryName: 'Household', difficulty: 'moderate', priority: 'low', estimatedDuration: 45, size: 'sm' },
  { key: 'task-8', title: 'Complete an Online Course Lesson', categoryName: 'Education', difficulty: 'moderate', priority: 'medium', estimatedDuration: 45, size: 'lg' },
  { key: 'task-9', title: 'Deep Clean My Workspace', categoryName: 'Household', difficulty: 'moderate', priority: 'medium', estimatedDuration: 60, size: 'md' },
  { key: 'task-10', title: 'Set My Monthly Personal Goals', categoryName: 'Personal Development', difficulty: 'easy', priority: 'high', estimatedDuration: 30, size: 'md' },
  { key: 'task-11', title: 'Finish a Personal Project', categoryName: 'Career', difficulty: 'very-hard', priority: 'high', estimatedDuration: 180, size: 'lg' },
  { key: 'task-12', title: 'Organize Computer Files', categoryName: 'Productivity', difficulty: 'very-easy', priority: 'low', estimatedDuration: 20, size: 'sm' },
  { key: 'task-13', title: 'Practice a Presentation', categoryName: 'Career', difficulty: 'hard', priority: 'urgent', estimatedDuration: 60, size: 'md' },
  { key: 'task-14', title: 'Finish a Creative Artwork', categoryName: 'Creativity', difficulty: 'hard', priority: 'medium', estimatedDuration: 120, size: 'lg' },
  { key: 'task-15', title: 'Prepare for an Upcoming Examination', categoryName: 'Education', difficulty: 'very-hard', priority: 'urgent', estimatedDuration: 150, size: 'lg' },
];

async function ensureDefaultCategories(ownerId) {
  const existing = await Category.find({ owner: ownerId }).lean();
  const byName = new Map(existing.map((c) => [c.name, c]));
  const missing = DEFAULT_CATEGORIES.filter((c) => !byName.has(c.name)).map((c) => ({
    owner: ownerId,
    name: c.name,
    color: c.color,
  }));
  if (missing.length > 0) {
    try {
      await Category.insertMany(missing, { ordered: false });
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }
  return Category.find({ owner: ownerId }).sort({ name: 1 }).lean();
}

module.exports = {
  TASK_XP,
  HABIT_XP,
  XP_BY_DIFFICULTY: TASK_XP,
  DEFAULT_CATEGORIES,
  DEFAULT_HABITS,
  DEFAULT_TASKS,
  ensureDefaultCategories,
};
