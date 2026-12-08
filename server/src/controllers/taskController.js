const Task = require('../models/Task');
const { DIFFICULTIES } = require('../models/Task');
const Category = require('../models/Category');
const User = require('../models/User');
const { parseDay } = require('../utils/date');
const { TASK_XP, awardXpOnce } = require('../utils/xp');
const { estimateDifficulty } = require('../utils/difficultyEstimator');
const { idIsValid, pickAllowed, escapeRegex } = require('./helpers');

const CREATE_FIELDS = [
  'title',
  'description',
  'category',
  'difficulty',
  'estimatedDifficulty',
  'priority',
  'status',
  'startDate',
  'dueDate',
  'estimatedDuration',
  'personalNotes',
  'subtasks',
];

const UPDATE_FIELDS = [
  'title',
  'description',
  'category',
  'difficulty',
  'priority',
  'status',
  'startDate',
  'dueDate',
  'estimatedDuration',
  'personalNotes',
];

const PRIORITY_RANK = { urgent: 4, high: 3, medium: 2, low: 1 };
const DIFFICULTY_RANK = { 'very-hard': 5, hard: 4, moderate: 3, easy: 2, 'very-easy': 1 };

function normalizeStatus(task, todayDate) {
  let status = task.status === 'done' ? 'completed' : task.status;
  if (status !== 'completed' && task.dueDate && todayDate) {
    const dueKey = new Date(task.dueDate).toISOString().slice(0, 10);
    const todayKey = todayDate.toISOString().slice(0, 10);
    if (dueKey < todayKey) status = 'overdue';
  }
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  const totalSubtasks = subtasks.length;
  const completedSubtasks = subtasks.filter((s) => s.isCompleted).length;
  const subtaskProgress = totalSubtasks === 0 ? 0 : Math.round((completedSubtasks / totalSubtasks) * 100);
  return {
    ...task,
    status,
    subtasks,
    totalSubtasks,
    completedSubtasks,
    subtaskProgress,
  };
}

async function checkCategory(categoryId, ownerId) {
  if (!idIsValid(categoryId)) return false;
  return Boolean(await Category.exists({ _id: categoryId, owner: ownerId }));
}

async function getUserDifficultyBias(userId) {
  const reviewed = await Task.find({
    owner: userId,
    type: { $ne: 'habit' },
    status: { $in: ['completed', 'done'] },
    actualDifficulty: { $in: DIFFICULTIES },
  })
    .select('estimatedDifficulty actualDifficulty')
    .sort({ completionDate: -1 })
    .limit(15)
    .lean();

  if (reviewed.length === 0) return 0;
  let deltaSum = 0;
  for (const t of reviewed) {
    const est = DIFFICULTY_RANK[t.estimatedDifficulty] || 3;
    const act = DIFFICULTY_RANK[t.actualDifficulty] || 3;
    deltaSum += act - est;
  }
  return deltaSum / reviewed.length;
}

exports.estimateTaskDifficulty = async (req, res, next) => {
  try {
    const { title, description, estimatedDuration, subtasksCount } = req.body || {};
    const user = await User.findById(req.user._id).select('experienceLevel').lean();
    const historyBias = await getUserDifficultyBias(req.user._id);
    const result = estimateDifficulty({
      kind: 'task',
      title,
      description,
      estimatedDuration,
      subtasksCount,
      experienceLevel: user?.experienceLevel || 'intermediate',
      historyBias,
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

// GET /api/tasks?category=&status=&priority=&difficulty=&search=&date=&sort=
exports.getTasks = async (req, res, next) => {
  try {
    const { category, status, priority, difficulty, search, date, sort } = req.query;
    const filter = { owner: req.user._id, type: { $ne: 'habit' } };

    if (category) {
      if (!idIsValid(category)) return res.status(400).json({ message: 'Invalid category ID' });
      filter.category = category;
    }
    if (priority) filter.priority = String(priority);
    if (difficulty) filter.difficulty = String(difficulty);
    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { personalNotes: regex }];
    }

    let todayDate = new Date();
    if (date) {
      const parsed = parseDay(String(date));
      if (!parsed) return res.status(400).json({ message: 'Invalid date. Use YYYY-MM-DD' });
      todayDate = parsed;
    } else {
      todayDate = parseDay(todayDate.toISOString().slice(0, 10));
    }

    let tasks = await Task.find(filter).populate('category', 'name color').sort({ createdAt: -1 }).lean();
    tasks = tasks.map((t) => normalizeStatus(t, todayDate));

    if (status) {
      const targetStatus = status === 'done' ? 'completed' : String(status);
      tasks = tasks.filter((t) => t.status === targetStatus);
    }

    if (sort === 'oldest') {
      tasks.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sort === 'dueDate') {
      tasks.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
    } else if (sort === 'priority') {
      tasks.sort((a, b) => (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0));
    } else if (sort === 'difficulty') {
      tasks.sort((a, b) => (DIFFICULTY_RANK[b.difficulty] || 0) - (DIFFICULTY_RANK[a.difficulty] || 0));
    }

    res.status(200).json(tasks);
  } catch (err) {
    next(err);
  }
};

// GET /api/tasks/:id
exports.getTaskById = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid task ID' });
    const todayDate = req.query.date ? parseDay(String(req.query.date)) : parseDay(new Date().toISOString().slice(0, 10));
    if (req.query.date && !todayDate) return res.status(400).json({ message: 'Invalid date. Use YYYY-MM-DD' });

    const task = await Task.findOne({ _id: req.params.id, owner: req.user._id, type: { $ne: 'habit' } })
      .populate('category', 'name color')
      .lean();
    if (!task) return res.status(404).json({ message: 'Task not found' });

    res.status(200).json(normalizeStatus(task, todayDate));
  } catch (err) {
    next(err);
  }
};

// POST /api/tasks
exports.createTask = async (req, res, next) => {
  try {
    const data = pickAllowed(req.body, CREATE_FIELDS);
    if (!data.category || !(await checkCategory(data.category, req.user._id))) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: { category: 'Please choose a valid category' },
      });
    }
    if (!data.description || !String(data.description).trim()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: { description: 'Task description is required' },
      });
    }

    // Never allow bypassing completion review on creation
    data.status = data.status === 'in-progress' ? 'in-progress' : 'pending';
    if (data.startDate === '') data.startDate = null;
    if (data.dueDate === '') data.dueDate = null;
    if (data.estimatedDuration === '' || data.estimatedDuration === undefined) data.estimatedDuration = null;

    if (Array.isArray(data.subtasks)) {
      data.subtasks = data.subtasks
        .map((s) => ({ title: typeof s === 'string' ? s.trim() : String(s?.title || '').trim(), isCompleted: false }))
        .filter((s) => s.title.length >= 2);
    }

    const user = await User.findById(req.user._id).select('experienceLevel').lean();
    const historyBias = await getUserDifficultyBias(req.user._id);
    const estimation = estimateDifficulty({
      kind: 'task',
      title: data.title,
      description: data.description,
      estimatedDuration: data.estimatedDuration,
      subtasksCount: Array.isArray(data.subtasks) ? data.subtasks.length : 0,
      experienceLevel: user?.experienceLevel || 'intermediate',
      historyBias,
    });
    data.estimatedDifficulty = data.estimatedDifficulty || estimation.difficulty;
    data.difficulty = data.difficulty || estimation.difficulty;

    const created = await Task.create({ ...data, owner: req.user._id, type: 'task' });
    const task = await Task.findById(created._id).populate('category', 'name color').lean();
    res.status(201).json(normalizeStatus(task, parseDay(new Date().toISOString().slice(0, 10))));
  } catch (err) {
    next(err);
  }
};

// PUT/PATCH /api/tasks/:id
exports.updateTask = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid task ID' });
    const data = pickAllowed(req.body, UPDATE_FIELDS);
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }
    if (data.category !== undefined && !(await checkCategory(data.category, req.user._id))) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: { category: 'Category not found' },
      });
    }
    if (data.status === 'completed' || data.status === 'done') {
      return res.status(400).json({
        message: 'Please complete tasks using the Task Completion Review modal',
      });
    }
    if (data.startDate === '') data.startDate = null;
    if (data.dueDate === '') data.dueDate = null;
    if (data.estimatedDuration === '') data.estimatedDuration = null;

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id, type: { $ne: 'habit' } },
      data,
      { new: true, runValidators: true }
    )
      .populate('category', 'name color')
      .lean();
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.status(200).json(normalizeStatus(task, parseDay(new Date().toISOString().slice(0, 10))));
  } catch (err) {
    next(err);
  }
};

// POST /api/tasks/:id/complete
exports.completeTask = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid task ID' });
    const task = await Task.findOne({ _id: req.params.id, owner: req.user._id, type: { $ne: 'habit' } }).populate(
      'category',
      'name color'
    );
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const {
      actualDuration = '',
      actualDifficulty = task.difficulty || 'moderate',
      satisfaction = null,
      completionNote = '',
      evidenceUrl = '',
    } = req.body || {};

    if (!String(actualDuration).trim()) {
      return res.status(400).json({ message: 'Please select how much time you actually spent' });
    }
    if (!DIFFICULTIES.includes(actualDifficulty)) {
      return res.status(400).json({ message: 'Please select a valid actual difficulty rating' });
    }
    if (satisfaction !== null && satisfaction !== undefined) {
      const satNum = Number(satisfaction);
      if (!Number.isInteger(satNum) || satNum < 1 || satNum > 5) {
        return res.status(400).json({ message: 'Satisfaction rating must be between 1 and 5' });
      }
    }
    const trimmedEvidence = typeof evidenceUrl === 'string' ? evidenceUrl.trim() : '';
    if (trimmedEvidence) {
      const isHttp = /^https?:\/\/\S+$/i.test(trimmedEvidence) && trimmedEvidence.length <= 1000;
      const isDataImg =
        /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(trimmedEvidence) &&
        trimmedEvidence.length <= 350000;
      if (!isHttp && !isDataImg) {
        return res.status(400).json({ message: 'Invalid evidence image' });
      }
    }

    task.status = 'completed';
    task.completionDate = task.completionDate || new Date();
    task.actualDuration = String(actualDuration).trim().slice(0, 60);
    task.actualDifficulty = actualDifficulty;
    task.satisfaction = satisfaction ? Number(satisfaction) : null;
    task.completionNote = typeof completionNote === 'string' ? completionNote.trim().slice(0, 500) : '';
    if (trimmedEvidence) task.evidenceUrl = trimmedEvidence;

    let xpEarnedNow = 0;
    let subtaskBonus = 0;
    let totalXpSummary = null;

    if (!task.xpClaimed) {
      const baseXp = TASK_XP[task.difficulty] || TASK_XP.moderate;
      const xpResult = await awardXpOnce({
        ownerId: req.user._id,
        activityId: task._id,
        activityType: 'task',
        activityTitle: task.title,
        xpAmount: baseXp,
        rewardDescription: `Completed ${task.difficulty.replace('-', ' ')} task "${task.title}"`,
        uniqueKey: `task:${task._id}`,
      });
      if (xpResult.awarded) {
        xpEarnedNow += baseXp;
        totalXpSummary = xpResult;
      }

      if (task.subtasks.length > 0 && task.subtasks.every((s) => s.isCompleted)) {
        const bonusResult = await awardXpOnce({
          ownerId: req.user._id,
          activityId: task._id,
          activityType: 'subtask-bonus',
          activityTitle: task.title,
          xpAmount: 5,
          rewardDescription: `Completed all subtasks for "${task.title}"`,
          uniqueKey: `subtask-bonus:${task._id}`,
        });
        if (bonusResult.awarded) {
          subtaskBonus = 5;
          xpEarnedNow += 5;
          totalXpSummary = bonusResult;
        }
      }

      task.xpClaimed = true;
      task.xpAwarded = xpEarnedNow;
    }

    await task.save();
    const plain = normalizeStatus(task.toObject(), parseDay(new Date().toISOString().slice(0, 10)));
    res.status(200).json({
      task: plain,
      xpEarned: xpEarnedNow,
      subtaskBonus,
      alreadyClaimed: xpEarnedNow === 0 && task.xpClaimed,
      totalXp: totalXpSummary?.totalXp,
      levelInfo: totalXpSummary?.levelInfo,
    });
  } catch (err) {
    next(err);
  }
};

// Subtasks CRUD
exports.addSubtask = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid task ID' });
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (title.length < 2 || title.length > 120) {
      return res.status(400).json({ message: 'Subtask title must be between 2 and 120 characters' });
    }
    const task = await Task.findOne({ _id: req.params.id, owner: req.user._id, type: { $ne: 'habit' } }).populate(
      'category',
      'name color'
    );
    if (!task) return res.status(404).json({ message: 'Task not found' });
    task.subtasks.push({ title, isCompleted: false });
    await task.save();
    res.status(201).json(normalizeStatus(task.toObject(), parseDay(new Date().toISOString().slice(0, 10))));
  } catch (err) {
    next(err);
  }
};

exports.updateSubtask = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id) || !idIsValid(req.params.subId)) {
      return res.status(400).json({ message: 'Invalid task or subtask ID' });
    }
    const task = await Task.findOne({ _id: req.params.id, owner: req.user._id, type: { $ne: 'habit' } }).populate(
      'category',
      'name color'
    );
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const sub = task.subtasks.id(req.params.subId);
    if (!sub) return res.status(404).json({ message: 'Subtask not found' });

    if (req.body?.title !== undefined) {
      const title = String(req.body.title).trim();
      if (title.length < 2 || title.length > 120) {
        return res.status(400).json({ message: 'Subtask title must be between 2 and 120 characters' });
      }
      sub.title = title;
    }
    if (req.body?.isCompleted !== undefined) {
      sub.isCompleted = Boolean(req.body.isCompleted);
      sub.completedAt = sub.isCompleted ? new Date() : null;
      // Moving from pending to in-progress when user starts checking off subtasks
      if (sub.isCompleted && task.status === 'pending') {
        task.status = 'in-progress';
      }
    }
    await task.save();
    res.status(200).json(normalizeStatus(task.toObject(), parseDay(new Date().toISOString().slice(0, 10))));
  } catch (err) {
    next(err);
  }
};

exports.deleteSubtask = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id) || !idIsValid(req.params.subId)) {
      return res.status(400).json({ message: 'Invalid task or subtask ID' });
    }
    const task = await Task.findOne({ _id: req.params.id, owner: req.user._id, type: { $ne: 'habit' } }).populate(
      'category',
      'name color'
    );
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const sub = task.subtasks.id(req.params.subId);
    if (!sub) return res.status(404).json({ message: 'Subtask not found' });
    sub.deleteOne();
    await task.save();
    res.status(200).json(normalizeStatus(task.toObject(), parseDay(new Date().toISOString().slice(0, 10))));
  } catch (err) {
    next(err);
  }
};

// DELETE /api/tasks/:id
exports.deleteTask = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid task ID' });
    const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id, type: { $ne: 'habit' } });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.status(200).json({ message: 'Task deleted', id: req.params.id });
  } catch (err) {
    next(err);
  }
};
