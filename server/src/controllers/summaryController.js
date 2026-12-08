const Task = require('../models/Task');
const Habit = require('../models/Habit');
const HabitCheckIn = require('../models/HabitCheckIn');
const { parseDay } = require('../utils/date');
const { syncUserXp } = require('../utils/xp');
const { addDays, toDayKey, computeHabitStats, isScheduledOnDate } = require('../utils/habitMetrics');
const { idIsValid } = require('./helpers');

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function toLocalDayKey(dateObj, tzOffsetMinutes) {
  const shifted = new Date(dateObj.getTime() - tzOffsetMinutes * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

function parseTzOffset(raw) {
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(-840, Math.min(840, n)) : 0;
}

function computeActivityStreak(activeDays, todayDate, todayKey) {
  let cursor = null;
  if (activeDays.has(todayKey)) cursor = todayDate;
  else {
    const yesterday = addDays(todayDate, -1);
    if (activeDays.has(toDayKey(yesterday))) cursor = yesterday;
  }
  if (!cursor) return 0;
  let streak = 0;
  while (activeDays.has(toDayKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function computeLongestActivityStreak(activeDays) {
  if (activeDays.size === 0) return 0;
  const sorted = Array.from(activeDays).sort();
  let best = 1;
  let current = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = parseDay(sorted[i - 1]);
    const curr = parseDay(sorted[i]);
    if (prev && curr && curr.getTime() - prev.getTime() === MS_PER_DAY) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }
  return best;
}

function isTaskCompleted(task) {
  return task.status === 'completed' || task.status === 'done';
}

function isTaskOverdue(task, todayKey) {
  if (isTaskCompleted(task) || !task.dueDate) return false;
  return toDayKey(new Date(task.dueDate)) < todayKey;
}

function percentDelta(current, previous) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

// GET /api/summary?date=YYYY-MM-DD&category=&tzOffset=
exports.getSummary = async (req, res, next) => {
  try {
    const day = parseDay(String(req.query.date || ''));
    if (!day) return res.status(400).json({ message: 'Invalid date. Use YYYY-MM-DD' });

    const tzOffset = parseTzOffset(req.query.tzOffset);
    const todayKey = String(req.query.date);

    const taskFilter = { owner: req.user._id, type: { $ne: 'habit' } };
    const habitFilter = { owner: req.user._id, isArchived: { $ne: true } };
    if (req.query.category) {
      if (!idIsValid(req.query.category)) return res.status(400).json({ message: 'Invalid category ID' });
      taskFilter.category = req.query.category;
      habitFilter.category = req.query.category;
    }

    const [tasks, habits, xpSync] = await Promise.all([
      Task.find(taskFilter).select('status difficulty dueDate completionDate updatedAt').lean(),
      Habit.find(habitFilter).lean(),
      syncUserXp(req.user._id),
    ]);

    const habitIds = habits.map((h) => h._id);
    const checkIns = habitIds.length
      ? await HabitCheckIn.find({ owner: req.user._id, habit: { $in: habitIds } }).lean()
      : [];

    const checkInsByHabit = new Map();
    const activeDays = new Set();
    let totalSuccessfulCheckIns = 0;

    for (const ci of checkIns) {
      const hKey = String(ci.habit);
      if (!checkInsByHabit.has(hKey)) checkInsByHabit.set(hKey, []);
      checkInsByHabit.get(hKey).push(ci);
      if (ci.isCompleted) {
        totalSuccessfulCheckIns += 1;
        const dKey = toDayKey(new Date(ci.checkInDate));
        if (dKey <= todayKey) activeDays.add(dKey);
      }
    }

    // Task stats (completely separated from Habit stats)
    let completedTasks = 0;
    let pendingTasks = 0;
    let inProgressTasks = 0;
    let overdueTasks = 0;
    let hardCompleted = 0;

    for (const task of tasks) {
      if (isTaskCompleted(task)) {
        completedTasks += 1;
        if (task.difficulty === 'hard' || task.difficulty === 'very-hard') hardCompleted += 1;
        const doneKey = task.completionDate
          ? toLocalDayKey(new Date(task.completionDate), tzOffset)
          : toLocalDayKey(new Date(task.updatedAt), tzOffset);
        if (doneKey <= todayKey) activeDays.add(doneKey);
      } else if (isTaskOverdue(task, todayKey)) {
        overdueTasks += 1;
      } else if (task.status === 'in-progress') {
        inProgressTasks += 1;
      } else {
        pendingTasks += 1;
      }
    }

    const totalTasks = tasks.length;
    const taskCompletionRate = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    // Habit stats
    let activeHabits = 0;
    let bestCurrentHabitStreak = 0;
    let longestHabitStreak = 0;
    let weeklyScheduledTotal = 0;
    let weeklyDoneTotal = 0;
    let monthlyScheduledTotal = 0;
    let monthlyDoneTotal = 0;
    let scheduledTodayCount = 0;
    let completedTodayHabits = 0;

    for (const habit of habits) {
      if (habit.isActive !== false) activeHabits += 1;
      const stats = computeHabitStats(habit, checkInsByHabit.get(String(habit._id)) || [], day);
      if (stats.currentStreak > bestCurrentHabitStreak) bestCurrentHabitStreak = stats.currentStreak;
      if (stats.longestStreak > longestHabitStreak) longestHabitStreak = stats.longestStreak;
      weeklyScheduledTotal += stats.weeklyScheduled;
      weeklyDoneTotal += stats.weeklyCompleted;
      if (stats.isScheduledToday) {
        scheduledTodayCount += 1;
        if (stats.todayCheckIn?.isCompleted) completedTodayHabits += 1;
      }

      // Monthly counts
      const startKey = habit.startDate
        ? toDayKey(new Date(habit.startDate))
        : habit.createdAt
          ? toDayKey(new Date(habit.createdAt))
          : todayKey;
      const doneSet = new Set(
        (checkInsByHabit.get(String(habit._id)) || []).filter((c) => c.isCompleted).map((c) => toDayKey(new Date(c.checkInDate)))
      );
      for (let i = 0; i < 30; i += 1) {
        const d = addDays(day, -i);
        const k = toDayKey(d);
        if (k < startKey) continue;
        if (isScheduledOnDate(habit, d)) {
          monthlyScheduledTotal += 1;
          if (doneSet.has(k)) monthlyDoneTotal += 1;
        }
      }
    }

    const weeklyHabitRate = weeklyScheduledTotal === 0 ? 0 : Math.round((weeklyDoneTotal / weeklyScheduledTotal) * 100);
    const monthlyHabitRate = monthlyScheduledTotal === 0 ? 0 : Math.round((monthlyDoneTotal / monthlyScheduledTotal) * 100);

    const dayStreak = computeActivityStreak(activeDays, day, todayKey);
    const longestStreak = Math.max(computeLongestActivityStreak(activeDays), longestHabitStreak);

    res.status(200).json({
      date: todayKey,
      total: totalTasks,
      completed: completedTasks,
      inProgress: inProgressTasks,
      pending: pendingTasks,
      percent: taskCompletionRate,
      tasksCompleted: completedTasks + totalSuccessfulCheckIns,
      activeHabits,
      hardCompleted,
      dayStreak,
      longestStreak,
      completionRate: taskCompletionRate,
      experiencePoints: xpSync.totalXp,
      level: xpSync.levelInfo.level,
      levelProgress: xpSync.levelInfo,
      taskStats: {
        totalTasks,
        completedTasks,
        pendingTasks,
        inProgressTasks,
        overdueTasks,
        completionRate: taskCompletionRate,
      },
      habitStats: {
        activeHabits,
        totalCheckIns: totalSuccessfulCheckIns,
        currentStreak: bestCurrentHabitStreak,
        longestStreak: longestHabitStreak,
        scheduledToday: scheduledTodayCount,
        completedToday: completedTodayHabits,
        weeklyCompletionRate: weeklyHabitRate,
        monthlyCompletionRate: monthlyHabitRate,
      },
    });
  } catch (err) {
    next(err);
  }
};

function parseDurationMinutes(str) {
  if (!str) return null;
  const map = {
    'Less than 15 minutes': 10,
    '15–30 minutes': 22,
    '15-30 minutes': 22,
    '30–60 minutes': 45,
    '30-60 minutes': 45,
    '1–2 hours': 90,
    '1-2 hours': 90,
    '2–4 hours': 180,
    '2-4 hours': 180,
    'More than 4 hours': 270,
  };
  if (map[str]) return map[str];
  const m = String(str).match(/(\d+)/);
  return m ? Number(m[1]) : null;
}

// GET /api/statistics?date=YYYY-MM-DD&tzOffset=
exports.getStatistics = async (req, res, next) => {
  try {
    const day = parseDay(String(req.query.date || ''));
    if (!day) return res.status(400).json({ message: 'Invalid date. Use YYYY-MM-DD' });
    const tzOffset = parseTzOffset(req.query.tzOffset);
    const todayKey = String(req.query.date);

    const [tasks, habits, checkIns] = await Promise.all([
      Task.find({ owner: req.user._id, type: { $ne: 'habit' } }).populate('category', 'name color').lean(),
      Habit.find({ owner: req.user._id, isArchived: { $ne: true } }).populate('category', 'name color').lean(),
      HabitCheckIn.find({ owner: req.user._id }).lean(),
    ]);

    const weekStartKey = toDayKey(addDays(day, -6));
    const prevWeekStartKey = toDayKey(addDays(day, -13));
    const prevWeekEndKey = toDayKey(addDays(day, -7));
    const monthStartKey = toDayKey(addDays(day, -29));
    const prevMonthStartKey = toDayKey(addDays(day, -59));
    const prevMonthEndKey = toDayKey(addDays(day, -30));

    const weekdayCounts = new Array(7).fill(0);
    const maintainedHabitIds = new Set();

    let tasksDoneThisWeek = 0;
    let habitsDoneThisWeek = 0;
    let tasksThisMonth = 0;
    let thisWeekTotal = 0;
    let lastWeekTotal = 0;
    let thisMonthTotal = 0;
    let lastMonthTotal = 0;

    const record = (dateKey, isHabit, habitId) => {
      const parsed = parseDay(dateKey);
      if (parsed) weekdayCounts[parsed.getUTCDay()] += 1;
      if (dateKey >= weekStartKey && dateKey <= todayKey) {
        thisWeekTotal += 1;
        if (isHabit) {
          habitsDoneThisWeek += 1;
          maintainedHabitIds.add(String(habitId));
        } else {
          tasksDoneThisWeek += 1;
        }
      } else if (dateKey >= prevWeekStartKey && dateKey <= prevWeekEndKey) {
        lastWeekTotal += 1;
      }

      if (dateKey >= monthStartKey && dateKey <= todayKey) {
        thisMonthTotal += 1;
        if (!isHabit) tasksThisMonth += 1;
      } else if (dateKey >= prevMonthStartKey && dateKey <= prevMonthEndKey) {
        lastMonthTotal += 1;
      }
    };

    const checkInsByHabit = new Map();
    let totalSuccessfulCheckIns = 0;
    let dailyScheduled = 0;
    let dailyCompleted = 0;

    for (const ci of checkIns) {
      const hId = String(ci.habit);
      if (!checkInsByHabit.has(hId)) checkInsByHabit.set(hId, []);
      checkInsByHabit.get(hId).push(ci);
      if (ci.isCompleted) {
        totalSuccessfulCheckIns += 1;
        const k = toDayKey(new Date(ci.checkInDate));
        if (k <= todayKey) record(k, true, ci.habit);
      }
    }

    // Task analytics aggregations
    const categoryUsage = new Map();
    const priorityDist = { low: 0, medium: 0, high: 0, urgent: 0 };
    const difficultyCompare = { matched: 0, harder: 0, easier: 0 };
    let completedTasksCount = 0;
    let overdueTasksCount = 0;
    let durationSum = 0;
    let durationCount = 0;

    for (const task of tasks) {
      if (task.category?.name) {
        categoryUsage.set(task.category.name, (categoryUsage.get(task.category.name) || 0) + 1);
      }
      if (priorityDist[task.priority] !== undefined) priorityDist[task.priority] += 1;
      if (isTaskCompleted(task)) {
        completedTasksCount += 1;
        const doneKey = task.completionDate
          ? toLocalDayKey(new Date(task.completionDate), tzOffset)
          : toLocalDayKey(new Date(task.updatedAt), tzOffset);
        if (doneKey <= todayKey) record(doneKey, false);

        const mins = parseDurationMinutes(task.actualDuration);
        if (mins) {
          durationSum += mins;
          durationCount += 1;
        }
        if (task.actualDifficulty && task.estimatedDifficulty) {
          const order = ['very-easy', 'easy', 'moderate', 'hard', 'very-hard'];
          const diff = order.indexOf(task.actualDifficulty) - order.indexOf(task.estimatedDifficulty);
          if (diff === 0) difficultyCompare.matched += 1;
          else if (diff > 0) difficultyCompare.harder += 1;
          else difficultyCompare.easier += 1;
        }
      } else if (isTaskOverdue(task, todayKey)) {
        overdueTasksCount += 1;
      }
    }

    let mostUsedCategory = null;
    for (const [name, count] of categoryUsage.entries()) {
      if (!mostUsedCategory || count > mostUsedCategory.count) mostUsedCategory = { name, count };
    }

    // Habit analytics aggregations
    let bestHabit = null;
    let weakestHabit = null;
    let bestCurrentStreak = 0;
    let bestLongestStreak = 0;
    let weeklySched = 0;
    let weeklyDone = 0;
    let monthlySched = 0;
    let monthlyDone = 0;

    for (const habit of habits) {
      const hCheckIns = checkInsByHabit.get(String(habit._id)) || [];
      const stats = computeHabitStats(habit, hCheckIns, day);
      if (stats.currentStreak > bestCurrentStreak) bestCurrentStreak = stats.currentStreak;
      if (stats.longestStreak > bestLongestStreak) bestLongestStreak = stats.longestStreak;
      weeklySched += stats.weeklyScheduled;
      weeklyDone += stats.weeklyCompleted;
      if (stats.isScheduledToday) {
        dailyScheduled += 1;
        if (stats.todayCheckIn?.isCompleted) dailyCompleted += 1;
      }

      if (stats.weeklyScheduled > 0) {
        const entry = { title: habit.title, rate: stats.weeklyCompletionRate, streak: stats.currentStreak };
        if (!bestHabit || entry.rate > bestHabit.rate) bestHabit = entry;
        if (!weakestHabit || entry.rate < weakestHabit.rate) weakestHabit = entry;
      }

      const startKey = habit.startDate
        ? toDayKey(new Date(habit.startDate))
        : habit.createdAt
          ? toDayKey(new Date(habit.createdAt))
          : todayKey;
      const doneSet = new Set(hCheckIns.filter((c) => c.isCompleted).map((c) => toDayKey(new Date(c.checkInDate))));
      for (let i = 0; i < 30; i += 1) {
        const d = addDays(day, -i);
        const k = toDayKey(d);
        if (k < startKey) continue;
        if (isScheduledOnDate(habit, d)) {
          monthlySched += 1;
          if (doneSet.has(k)) monthlyDone += 1;
        }
      }
    }

    const taskCompletionRate = tasks.length === 0 ? 0 : Math.round((completedTasksCount / tasks.length) * 100);
    const byWeekday = WEEKDAYS.map((fullDay, idx) => ({
      day: fullDay.slice(0, 3),
      fullDay,
      count: weekdayCounts[idx],
    }));

    let mostProductiveDay = null;
    for (const entry of byWeekday) {
      if (entry.count > 0 && (!mostProductiveDay || entry.count > mostProductiveDay.count)) {
        mostProductiveDay = entry;
      }
    }

    res.status(200).json({
      tasksCompletedThisWeek: tasksDoneThisWeek + habitsDoneThisWeek,
      tasksDoneThisWeek,
      habitsDoneThisWeek,
      habitsMaintained: maintainedHabitIds.size,
      totalHabits: habits.length,
      completionRate: taskCompletionRate,
      mostProductiveDay,
      byWeekday,
      weeklyComparison: {
        current: thisWeekTotal,
        previous: lastWeekTotal,
        delta: thisWeekTotal - lastWeekTotal,
        percentChange: percentDelta(thisWeekTotal, lastWeekTotal),
      },
      monthlyComparison: {
        current: thisMonthTotal,
        previous: lastMonthTotal,
        delta: thisMonthTotal - lastMonthTotal,
        percentChange: percentDelta(thisMonthTotal, lastMonthTotal),
      },
      taskAnalytics: {
        totalTasks: tasks.length,
        completedTasks: completedTasksCount,
        completionRate: taskCompletionRate,
        completedThisWeek: tasksDoneThisWeek,
        completedThisMonth: tasksThisMonth,
        mostUsedCategory,
        averageActualMinutes: durationCount === 0 ? null : Math.round(durationSum / durationCount),
        difficultyAccuracy: difficultyCompare,
        priorityDistribution: priorityDist,
        overdueCount: overdueTasksCount,
      },
      habitAnalytics: {
        totalHabits: habits.length,
        totalCheckIns: totalSuccessfulCheckIns,
        dailyCompletionRate: dailyScheduled === 0 ? 0 : Math.round((dailyCompleted / dailyScheduled) * 100),
        weeklyCompletionRate: weeklySched === 0 ? 0 : Math.round((weeklyDone / weeklySched) * 100),
        monthlyCompletionRate: monthlySched === 0 ? 0 : Math.round((monthlyDone / monthlySched) * 100),
        currentStreak: bestCurrentStreak,
        longestStreak: bestLongestStreak,
        mostConsistentHabit: bestHabit,
        leastConsistentHabit: weakestHabit,
      },
    });
  } catch (err) {
    next(err);
  }
};
