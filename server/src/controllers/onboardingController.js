const Task = require('../models/Task');
const { DIFFICULTIES } = require('../models/Task');
const Habit = require('../models/Habit');
const {
  DEFAULT_HABITS,
  DEFAULT_TASKS,
  TASK_XP,
  HABIT_XP,
  ensureDefaultCategories,
} = require('../data/onboardingDefaults');
const { daysForFrequency } = require('../utils/habitMetrics');
const { publicUser } = require('../utils/auth');

const PRESET_HABIT_MAP = new Map(DEFAULT_HABITS.map((item) => [item.key, item]));
const PRESET_TASK_MAP = new Map(DEFAULT_TASKS.map((item) => [item.key, item]));

exports.getPresets = async (req, res, next) => {
  try {
    const categories = await ensureDefaultCategories(req.user._id);
    res.status(200).json({
      categories,
      habits: DEFAULT_HABITS,
      tasks: DEFAULT_TASKS,
      taskXp: TASK_XP,
      habitXp: HABIT_XP,
    });
  } catch (err) {
    next(err);
  }
};

exports.completeOnboarding = async (req, res, next) => {
  try {
    const { selectedKeys = [], customItems = [] } = req.body || {};
    if (!Array.isArray(selectedKeys) || !Array.isArray(customItems)) {
      return res.status(400).json({ message: 'Invalid onboarding selection payload' });
    }

    const categories = await ensureDefaultCategories(req.user._id);
    const catByName = new Map(categories.map((c) => [c.name, c._id]));
    const catById = new Map(categories.map((c) => [String(c._id), c._id]));

    const taskDocs = [];
    const habitDocs = [];
    const seenKeys = new Set();

    for (const rawKey of selectedKeys) {
      const key = String(rawKey);
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const presetHabit = PRESET_HABIT_MAP.get(key);
      if (presetHabit) {
        const categoryId = catByName.get(presetHabit.categoryName) || categories[0]?._id;
        if (categoryId) {
          habitDocs.push({
            owner: req.user._id,
            title: presetHabit.title,
            description: `Daily routine: ${presetHabit.title}`,
            category: categoryId,
            difficulty: presetHabit.difficulty,
            estimatedDifficulty: presetHabit.difficulty,
            trackingType: presetHabit.trackingType || 'yes-no',
            targetValue: presetHabit.targetValue || 1,
            targetUnit: presetHabit.targetUnit || 'time',
            frequency: presetHabit.frequency || 'every-day',
            scheduledDays: presetHabit.scheduledDays || [0, 1, 2, 3, 4, 5, 6],
          });
        }
        continue;
      }

      const presetTask = PRESET_TASK_MAP.get(key);
      if (presetTask) {
        const categoryId = catByName.get(presetTask.categoryName) || categories[0]?._id;
        if (categoryId) {
          taskDocs.push({
            owner: req.user._id,
            title: presetTask.title,
            description: `Goal: ${presetTask.title}`,
            type: 'task',
            category: categoryId,
            difficulty: presetTask.difficulty,
            estimatedDifficulty: presetTask.difficulty,
            priority: presetTask.priority || 'medium',
            estimatedDuration: presetTask.estimatedDuration || null,
            status: 'in-progress',
          });
        }
      }
    }

    for (const item of customItems) {
      const title = typeof item?.title === 'string' ? item.title.trim() : '';
      const type = item?.type === 'habit' ? 'habit' : 'task';
      const difficulty = DIFFICULTIES.includes(item?.difficulty) ? item.difficulty : 'moderate';
      const categoryId = catById.get(String(item?.category)) || catByName.get(String(item?.categoryName));
      if (title.length < 3 || title.length > 100) {
        return res.status(400).json({ message: 'Custom item titles must be between 3 and 100 characters' });
      }
      if (!categoryId) {
        return res.status(400).json({ message: 'Please choose a valid category for each custom item' });
      }
      if (type === 'habit') {
        habitDocs.push({
          owner: req.user._id,
          title,
          description: `Custom habit: ${title}`,
          category: categoryId,
          difficulty,
          estimatedDifficulty: difficulty,
          trackingType: 'yes-no',
          targetValue: 1,
          targetUnit: 'time',
          frequency: 'every-day',
          scheduledDays: daysForFrequency('every-day'),
        });
      } else {
        taskDocs.push({
          owner: req.user._id,
          title,
          description: `Custom task: ${title}`,
          type: 'task',
          category: categoryId,
          difficulty,
          estimatedDifficulty: difficulty,
          priority: 'medium',
          status: 'in-progress',
        });
      }
    }

    if (taskDocs.length > 0) await Task.insertMany(taskDocs);
    if (habitDocs.length > 0) await Habit.insertMany(habitDocs);

    req.user.hasCompletedOnboarding = true;
    await req.user.save();

    res.status(200).json({
      user: publicUser(req.user),
      createdCount: taskDocs.length + habitDocs.length,
    });
  } catch (err) {
    next(err);
  }
};
