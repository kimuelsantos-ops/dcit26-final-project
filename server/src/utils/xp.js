const User = require('../models/User');
const XpTransaction = require('../models/XpTransaction');

const TASK_XP = {
  'very-easy': 5,
  easy: 10,
  moderate: 20,
  hard: 35,
  'very-hard': 50,
};

const HABIT_XP = {
  'very-easy': 2,
  easy: 4,
  moderate: 6,
  hard: 8,
  'very-hard': 10,
};

const WEEKLY_BONUS_TIERS = [
  { minCheckIns: 7, bonus: 20, label: '7-day weekly consistency bonus' },
  { minCheckIns: 5, bonus: 10, label: '5-day weekly consistency bonus' },
  { minCheckIns: 3, bonus: 5, label: '3-day weekly consistency bonus' },
];

function computeLevel(xp) {
  let level = 1;
  let remaining = Math.max(0, Number(xp) || 0);
  let required = 100;
  while (remaining >= required) {
    remaining -= required;
    level += 1;
    required = 50 * (level + 1);
  }
  return {
    level,
    xpInLevel: remaining,
    xpForNextLevel: required,
    percent: Math.round((remaining / required) * 100),
  };
}

async function syncUserXp(userId) {
  const agg = await XpTransaction.aggregate([
    { $match: { owner: userId } },
    { $group: { _id: null, total: { $sum: '$xpAmount' } } },
  ]);
  const totalXp = Math.max(0, agg[0]?.total || 0);
  const levelInfo = computeLevel(totalXp);
  await User.findByIdAndUpdate(userId, { totalXp, currentLevel: levelInfo.level });
  return { totalXp, levelInfo };
}

async function awardXpOnce({ ownerId, activityId, activityType, activityTitle, xpAmount, rewardDescription, uniqueKey }) {
  if (!xpAmount || xpAmount <= 0) return { awarded: false, xpAmount: 0 };
  try {
    await XpTransaction.create({
      owner: ownerId,
      activityId: activityId || null,
      activityType,
      activityTitle,
      xpAmount,
      rewardDescription,
      uniqueKey,
    });
    const synced = await syncUserXp(ownerId);
    return { awarded: true, xpAmount, ...synced };
  } catch (err) {
    if (err.code === 11000) {
      return { awarded: false, xpAmount: 0 };
    }
    throw err;
  }
}

module.exports = {
  TASK_XP,
  HABIT_XP,
  WEEKLY_BONUS_TIERS,
  computeLevel,
  syncUserXp,
  awardXpOnce,
};
