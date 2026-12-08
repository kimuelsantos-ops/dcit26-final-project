const { parseDay } = require('./date');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function addDays(utcMidnightDate, deltaDays) {
  return new Date(utcMidnightDate.getTime() + deltaDays * MS_PER_DAY);
}

function toDayKey(dateObj) {
  return dateObj.toISOString().slice(0, 10);
}

function daysForFrequency(frequency, customDays = []) {
  switch (frequency) {
    case 'every-day':
      return [0, 1, 2, 3, 4, 5, 6];
    case 'weekdays':
      return [1, 2, 3, 4, 5];
    case 'weekends':
      return [0, 6];
    default: {
      const cleaned = Array.from(new Set((customDays || []).map(Number).filter((d) => d >= 0 && d <= 6))).sort(
        (a, b) => a - b
      );
      if (cleaned.length > 0) return cleaned;
      if (frequency === '3-times-week') return [1, 3, 5];
      if (frequency === '4-times-week') return [1, 2, 4, 6];
      if (frequency === '5-times-week') return [1, 2, 3, 4, 5];
      return [0, 1, 2, 3, 4, 5, 6];
    }
  }
}

function isScheduledOnDate(habit, dayDate) {
  if (!dayDate) return false;
  if (habit.startDate) {
    const startKey = toDayKey(new Date(habit.startDate));
    if (toDayKey(dayDate) < startKey) return false;
  }
  const dow = dayDate.getUTCDay();
  const days = Array.isArray(habit.scheduledDays) && habit.scheduledDays.length > 0 ? habit.scheduledDays : [0,1,2,3,4,5,6];
  return days.includes(dow);
}

/**
 * Computes current streak, longest streak, weekly/monthly rates using only scheduled days.
 * Unscheduled days neither add to nor break streaks.
 */
function computeHabitStats(habit, checkIns, todayDate) {
  const completedKeys = new Set();
  const checkInByKey = new Map();

  for (const ci of checkIns) {
    const key = toDayKey(new Date(ci.checkInDate));
    checkInByKey.set(key, ci);
    if (ci.isCompleted) completedKeys.add(key);
  }

  const todayKey = toDayKey(todayDate);
  const startKey = habit.startDate
    ? toDayKey(new Date(habit.startDate))
    : habit.createdAt
      ? toDayKey(new Date(habit.createdAt))
      : todayKey;

  const lookbackStart = addDays(todayDate, -180);
  const effectiveStartKey = startKey > toDayKey(lookbackStart) ? startKey : toDayKey(lookbackStart);

  // Current streak: walk backwards from today over scheduled days; today uncompleted doesn't break streak until day ends
  let currentStreak = 0;
  let cursor = todayDate;
  for (let i = 0; i < 366; i += 1) {
    const key = toDayKey(cursor);
    if (key < effectiveStartKey && !completedKeys.has(key)) break;
    const scheduled = isScheduledOnDate(habit, cursor);
    if (scheduled) {
      if (completedKeys.has(key)) {
        currentStreak += 1;
      } else if (key !== todayKey) {
        break;
      }
    } else if (completedKeys.has(key)) {
      currentStreak += 1;
    }
    cursor = addDays(cursor, -1);
  }

  // Longest streak across scheduled days from effectiveStartKey..todayKey
  let longestStreak = 0;
  let running = 0;
  let scan = parseDay(effectiveStartKey) || todayDate;
  while (toDayKey(scan) <= todayKey) {
    const key = toDayKey(scan);
    if (isScheduledOnDate(habit, scan)) {
      if (completedKeys.has(key)) {
        running += 1;
        if (running > longestStreak) longestStreak = running;
      } else if (key !== todayKey) {
        running = 0;
      }
    } else if (completedKeys.has(key)) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    }
    scan = addDays(scan, 1);
  }
  longestStreak = Math.max(longestStreak, currentStreak);

  const calcWindowRate = (daysCount) => {
    let scheduledCount = 0;
    let doneCount = 0;
    for (let offset = 0; offset < daysCount; offset += 1) {
      const d = addDays(todayDate, -offset);
      const key = toDayKey(d);
      if (key < startKey) continue;
      if (isScheduledOnDate(habit, d)) {
        scheduledCount += 1;
        if (completedKeys.has(key)) doneCount += 1;
      }
    }
    return {
      scheduled: scheduledCount,
      completed: doneCount,
      rate: scheduledCount === 0 ? 0 : Math.round((doneCount / scheduledCount) * 100),
    };
  };

  const weekly = calcWindowRate(7);
  const monthly = calcWindowRate(30);

  return {
    totalCheckIns: completedKeys.size,
    currentStreak,
    longestStreak,
    weeklyCompletionRate: weekly.rate,
    weeklyCompleted: weekly.completed,
    weeklyScheduled: weekly.scheduled,
    monthlyCompletionRate: monthly.rate,
    isScheduledToday: isScheduledOnDate(habit, todayDate),
    todayCheckIn: checkInByKey.get(todayKey) || null,
  };
}

module.exports = {
  addDays,
  toDayKey,
  daysForFrequency,
  isScheduledOnDate,
  computeHabitStats,
};
