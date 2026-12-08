const mongoose = require('mongoose');

const ACTIVITY_TYPES = ['task', 'habit', 'consistency-bonus', 'subtask-bonus'];

const xpTransactionSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    activityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    activityType: { type: String, enum: ACTIVITY_TYPES, required: true },
    activityTitle: { type: String, required: true, trim: true },
    xpAmount: { type: Number, required: true },
    rewardDescription: { type: String, required: true, trim: true },
    uniqueKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

xpTransactionSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model('XpTransaction', xpTransactionSchema);
module.exports.ACTIVITY_TYPES = ACTIVITY_TYPES;
