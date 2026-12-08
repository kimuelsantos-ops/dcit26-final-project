const mongoose = require('mongoose');

const habitCheckInSchema = new mongoose.Schema(
  {
    habit: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    checkInDate: { type: Date, required: [true, 'Check-in date is required'] },
    actualValue: { type: Number, min: 0, default: 0 },
    completionPercentage: { type: Number, min: 0, default: 0 },
    isCompleted: { type: Boolean, default: false },
    xpEarned: { type: Number, default: 0 },
    reflectionNote: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

habitCheckInSchema.index({ habit: 1, checkInDate: 1 }, { unique: true });

module.exports = mongoose.model('HabitCheckIn', habitCheckInSchema);
