const mongoose = require('mongoose');

const habitLogSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: [true, 'Task is required'] },
    date: { type: Date, required: [true, 'Date is required'] },
    completed: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// One log per habit per day
habitLogSchema.index({ task: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('HabitLog', habitLogSchema);
