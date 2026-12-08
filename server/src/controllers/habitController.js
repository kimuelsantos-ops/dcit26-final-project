const Habit = require('../models/Habit');
const HabitCheckIn = require('../models/HabitCheckIn');
const Category = require('../models/Category');
const User = require('../models/User');
const XpTransaction = require('../models/XpTransaction');
const { parseDay } = require('../utils/date');
const { HABIT_XP, WEEKLY_BONUS_TIERS, awardXpOnce, syncUserXp } = require('../utils/xp');
const { estimateDifficulty } = require('../utils/difficultyEstimator');
const { addDays, toDayKey, daysForFrequency, computeHabitStats } = require('../utils/habitMetrics');
const { idIsValid, pickAllowed, escapeRegex } = require('./helpers');

const FIELDS = [
  'title',
  'description',
  'category',
  'difficulty',
  'estimatedDifficulty',
  'trackingType',
  'targetValue',
  'targetUnit',
  'frequency',
  'scheduledDays',
  'reminderEnabled',
  'reminderTime',
  'startDate',
  'personalNotes',
  'isActive',
  'isArchived',
];

async function checkCategory(categoryId, ownerId) {
  if (!idIsValid(categoryId)) return false;
  return Boolean(await Category.exists({ _id: categoryId, owner: ownerId }));
}

function getMondayKey(dayDate) {
  const dow = dayDate.getUTCDay();
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  return toDayKey(addDays(dayDate, diffToMonday));
}

exports.estimateHabitDifficulty = async (req, res, next) => {
  try {
    const { title, description, trackingType, targetValue, targetUnit, frequency, scheduledDays } = req.body || {};
    const user = await User.findById(req.user._id).select('experienceLevel').lean();
    const resolvedDays = daysForFrequency(frequency || 'every-day', scheduledDays);

    const recentLogs = await HabitCheckIn.find({ owner: req.user._id })
      .sort({ checkInDate: -1 })
      .limit(30)
      .lean();
    let historyBias = 0;
    if (recentLogs.length >= 5) {
      const rate = recentLogs.filter((l) => l.isCompleted).length / recentLogs.length;
      if (rate < 0.4) historyBias = 0.35;
      else if (rate > 0.85) historyBias = -0.25;
    }

    const result = estimateDifficulty({
      kind: 'habit',
      title,
      description,
      trackingType,
      targetValue,
      targetUnit,
      scheduledDaysCount: resolvedDays.length,
      experienceLevel: user?.experienceLevel || 'intermediate',
      historyBias,
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

// GET /api/habits?date=YYYY-MM-DD&category=&search=&includeArchived=true
exports.getHabits = async (req, res, next) => {
  try {
    const { date, category, search, includeArchived } = req.query;
    const filter = { owner: req.user._id };
    if (includeArchived !== 'true') filter.isArchived = { $ne: true };
    if (category) {
      if (!idIsValid(category)) return res.status(400).json({ message: 'Invalid category ID' });
      filter.category = category;
    }
    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { personalNotes: regex }];
    }

    const todayDate = date
      ? parseDay(String(date))
      : parseDay(new Date().toISOString().slice(0, 10));
    if (date && !todayDate) return res.status(400).json({ message: 'Invalid date. Use YYYY-MM-DD' });

    const habits = await Habit.find(filter).populate('category', 'name color').sort({ createdAt: -1 }).lean();
    const habitIds = habits.map((h) => h._id);
    const checkIns = habitIds.length
      ? await HabitCheckIn.find({ owner: req.user._id, habit: { $in: habitIds } }).lean()
      : [];

    const checkInsByHabit = new Map();
    for (const ci of checkIns) {
      const key = String(ci.habit);
      if (!checkInsByHabit.has(key)) checkInsByHabit.set(key, []);
      checkInsByHabit.get(key).push(ci);
    }

    const enriched = habits.map((habit) => {
      const stats = computeHabitStats(habit, checkInsByHabit.get(String(habit._id)) || [], todayDate);
      return { ...habit, ...stats };
    });

    res.status(200).json(enriched);
  } catch (err) {
    next(err);
  }
};

// GET /api/habits/:id?date=YYYY-MM-DD
exports.getHabitById = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid habit ID' });
    const todayDate = req.query.date
      ? parseDay(String(req.query.date))
      : parseDay(new Date().toISOString().slice(0, 10));
    if (req.query.date && !todayDate) return res.status(400).json({ message: 'Invalid date. Use YYYY-MM-DD' });

    const habit = await Habit.findOne({ _id: req.params.id, owner: req.user._id })
      .populate('category', 'name color')
      .lean();
    if (!habit) return res.status(404).json({ message: 'Habit not found' });

    const checkIns = await HabitCheckIn.find({ owner: req.user._id, habit: habit._id })
      .sort({ checkInDate: -1 })
      .lean();
    const stats = computeHabitStats(habit, checkIns, todayDate);

    res.status(200).json({ ...habit, ...stats, checkIns });
  } catch (err) {
    next(err);
  }
};

// POST /api/habits
exports.createHabit = async (req, res, next) => {
  try {
    const data = pickAllowed(req.body, FIELDS);
    if (!data.category || !(await checkCategory(data.category, req.user._id))) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: { category: 'Please choose a valid category' },
      });
    }
    if (!data.description || !String(data.description).trim()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: { description: 'Habit description is required' },
      });
    }

    data.trackingType = data.trackingType === 'measurable' ? 'measurable' : 'yes-no';
    if (data.trackingType === 'yes-no') {
      data.targetValue = 1;
      data.targetUnit = data.targetUnit || 'time';
    } else {
      data.targetValue = Math.max(1, Number(data.targetValue) || 1);
      data.targetUnit = String(data.targetUnit || 'units').trim().slice(0, 30);
    }

    data.frequency = data.frequency || 'every-day';
    data.scheduledDays = daysForFrequency(data.frequency, data.scheduledDays);
    if (data.startDate === '') data.startDate = null;

    const user = await User.findById(req.user._id).select('experienceLevel').lean();
    const est = estimateDifficulty({
      kind: 'habit',
      title: data.title,
      description: data.description,
      trackingType: data.trackingType,
      targetValue: data.targetValue,
      targetUnit: data.targetUnit,
      scheduledDaysCount: data.scheduledDays.length,
      experienceLevel: user?.experienceLevel || 'intermediate',
    });
    data.estimatedDifficulty = data.estimatedDifficulty || est.difficulty;
    data.difficulty = data.difficulty || est.difficulty;

    const created = await Habit.create({ ...data, owner: req.user._id });
    const habit = await Habit.findById(created._id).populate('category', 'name color').lean();
    const stats = computeHabitStats(habit, [], parseDay(new Date().toISOString().slice(0, 10)));
    res.status(201).json({ ...habit, ...stats });
  } catch (err) {
    next(err);
  }
};

// PUT/PATCH /api/habits/:id
exports.updateHabit = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid habit ID' });
    const data = pickAllowed(req.body, FIELDS);
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }
    if (data.category !== undefined && !(await checkCategory(data.category, req.user._id))) {
      return res.status(400).json({ message: 'Validation failed', errors: { category: 'Category not found' } });
    }
    if (data.frequency !== undefined || data.scheduledDays !== undefined) {
      const existing = await Habit.findOne({ _id: req.params.id, owner: req.user._id }).lean();
      if (!existing) return res.status(404).json({ message: 'Habit not found' });
      const freq = data.frequency || existing.frequency;
      data.scheduledDays = daysForFrequency(freq, data.scheduledDays ?? existing.scheduledDays);
    }
    if (data.trackingType === 'yes-no') {
      data.targetValue = 1;
    } else if (data.targetValue !== undefined) {
      data.targetValue = Math.max(1, Number(data.targetValue) || 1);
    }
    if (data.startDate === '') data.startDate = null;

    const habit = await Habit.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, data, {
      new: true,
      runValidators: true,
    })
      .populate('category', 'name color')
      .lean();
    if (!habit) return res.status(404).json({ message: 'Habit not found' });

    const checkIns = await HabitCheckIn.find({ owner: req.user._id, habit: habit._id }).lean();
    const stats = computeHabitStats(habit, checkIns, parseDay(new Date().toISOString().slice(0, 10)));
    res.status(200).json({ ...habit, ...stats });
  } catch (err) {
    next(err);
  }
};

// POST /api/habits/:id/snooze
exports.snoozeReminder = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid habit ID' });
    const minutes = Math.max(5, Math.min(1440, Number(req.body?.minutes) || 60));
    const snoozeUntil = new Date(Date.now() + minutes * 60 * 1000);
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { reminderSnoozedUntil: snoozeUntil },
      { new: true }
    ).lean();
    if (!habit) return res.status(404).json({ message: 'Habit not found' });
    res.status(200).json({ reminderSnoozedUntil: habit.reminderSnoozedUntil });
  } catch (err) {
    next(err);
  }
};

// POST /api/habits/:id/check-in
exports.checkInHabit = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid habit ID' });
    const { date, today, actualValue, completed, reflectionNote } = req.body || {};

    const checkInDay = parseDay(String(date || ''));
    if (!checkInDay) return res.status(400).json({ message: 'Invalid date. Use YYYY-MM-DD' });

    const todayKey = String(today || date);
    const todayDay = parseDay(todayKey);
    if (!todayDay) return res.status(400).json({ message: 'Invalid today date. Use YYYY-MM-DD' });

    const habit = await Habit.findOne({ _id: req.params.id, owner: req.user._id }).populate('category', 'name color');
    if (!habit) return res.status(404).json({ message: 'Habit not found' });

    const target = habit.trackingType === 'measurable' ? Math.max(1, habit.targetValue) : 1;
    const numericVal =
      habit.trackingType === 'measurable'
        ? Math.max(0, Number(actualValue) || 0)
        : completed
          ? 1
          : 0;
    const completionPercentage = Math.round((numericVal / target) * 10000) / 100;
    const isCompleted = habit.trackingType === 'measurable' ? numericVal >= target : Boolean(completed);
    const note = typeof reflectionNote === 'string' ? reflectionNote.trim().slice(0, 500) : '';

    const checkIn = await HabitCheckIn.findOneAndUpdate(
      { habit: habit._id, owner: req.user._id, checkInDate: checkInDay },
      {
        $set: {
          actualValue: numericVal,
          completionPercentage,
          isCompleted,
          reflectionNote: note,
        },
        $setOnInsert: { owner: req.user._id, xpEarned: 0 },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    let xpEarnedNow = 0;
    let bonusAwarded = 0;
    let bonusLabel = '';
    let xpSync = null;

    // Prevent earning XP by editing historical dates; only award once per current scheduled day
    const isCurrentDay = String(date) === todayKey;
    if (isCompleted && isCurrentDay && checkIn.xpEarned === 0) {
      const baseXp = HABIT_XP[habit.difficulty] || HABIT_XP.moderate;
      const baseRes = await awardXpOnce({
        ownerId: req.user._id,
        activityId: habit._id,
        activityType: 'habit',
        activityTitle: habit.title,
        xpAmount: baseXp,
        rewardDescription: `Completed "${habit.title}" habit check-in`,
        uniqueKey: `habit:${habit._id}:${date}`,
      });
      if (baseRes.awarded) {
        xpEarnedNow += baseXp;
        checkIn.xpEarned = baseXp;
        await checkIn.save();
        xpSync = baseRes;
      }

      // Weekly consistency bonus: only highest applicable tier (never stack lower milestones)
      const mondayKey = getMondayKey(todayDay);
      const mondayDate = parseDay(mondayKey);
      const sundayDate = addDays(mondayDate, 6);

      const weekCompletedCount = await HabitCheckIn.countDocuments({
        owner: req.user._id,
        isCompleted: true,
        checkInDate: { $gte: mondayDate, $lte: sundayDate },
      });

      const bestTier = WEEKLY_BONUS_TIERS.find((t) => weekCompletedCount >= t.minCheckIns);
      if (bestTier) {
        const existingBonuses = await XpTransaction.find({
          owner: req.user._id,
          activityType: 'consistency-bonus',
          uniqueKey: { $regex: `^weekly-bonus:${req.user._id}:${mondayKey}:` },
        }).lean();

        const alreadyAwarded = existingBonuses.reduce((sum, tx) => sum + tx.xpAmount, 0);
        const netBonus = bestTier.bonus - alreadyAwarded;
        if (netBonus > 0) {
          const bonusRes = await awardXpOnce({
            ownerId: req.user._id,
            activityId: habit._id,
            activityType: 'consistency-bonus',
            activityTitle: 'Weekly Consistency Bonus',
            xpAmount: netBonus,
            rewardDescription: `${bestTier.label} (${weekCompletedCount} check-ins)`,
            uniqueKey: `weekly-bonus:${req.user._id}:${mondayKey}:tier-${bestTier.minCheckIns}`,
          });
          if (bonusRes.awarded) {
            bonusAwarded = netBonus;
            bonusLabel = bestTier.label;
            xpEarnedNow += netBonus;
            xpSync = bonusRes;
          }
        }
      }
    }

    if (!xpSync) {
      xpSync = await syncUserXp(req.user._id);
    }

    const allCheckIns = await HabitCheckIn.find({ owner: req.user._id, habit: habit._id })
      .sort({ checkInDate: -1 })
      .lean();
    const stats = computeHabitStats(habit.toObject(), allCheckIns, todayDay);

    res.status(200).json({
      habit: { ...habit.toObject(), ...stats, checkIns: allCheckIns },
      checkIn,
      xpEarned: xpEarnedNow,
      bonusAwarded,
      bonusLabel,
      totalXp: xpSync.totalXp,
      levelInfo: xpSync.levelInfo,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/habits/:id
exports.deleteHabit = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid habit ID' });
    const habit = await Habit.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!habit) return res.status(404).json({ message: 'Habit not found' });
    await HabitCheckIn.deleteMany({ owner: req.user._id, habit: habit._id });
    res.status(200).json({ message: 'Habit deleted', id: req.params.id });
  } catch (err) {
    next(err);
  }
};
