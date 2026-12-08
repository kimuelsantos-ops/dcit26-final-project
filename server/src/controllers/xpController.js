const XpTransaction = require('../models/XpTransaction');
const { syncUserXp } = require('../utils/xp');

// GET /api/xp/history
exports.getXpHistory = async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const [transactions, synced] = await Promise.all([
      XpTransaction.find({ owner: req.user._id }).sort({ createdAt: -1 }).limit(limit).lean(),
      syncUserXp(req.user._id),
    ]);
    res.status(200).json({
      transactions,
      totalXp: synced.totalXp,
      levelInfo: synced.levelInfo,
    });
  } catch (err) {
    next(err);
  }
};
