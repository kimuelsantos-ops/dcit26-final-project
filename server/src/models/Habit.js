const mongoose = require('mongoose');
const { DIFFICULTIES } = require('./Task');

const TRACKING_TYPES = ['yes-no', 'measurable'];
const FREQUENCIES = [
  'every-day',
  'weekdays',
  'weekends',
  '3-times-week',
  '4-times-week',
  '5-times-week',
  'custom',
];

const habitSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: {
      type: String,
      required: [true, 'Habit name is required'],
      trim: true,
      minlength: [3, 'Habit name must be at least 3 characters'],
      maxlength: [100, 'Habit name must be at most 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Description must be at most 1000 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    difficulty: {
      type: String,
      enum: { values: DIFFICULTIES, message: 'Invalid difficulty level' },
      default: 'moderate',
    },
    estimatedDifficulty: {
      type: String,
      enum: { values: DIFFICULTIES, message: 'Invalid estimated difficulty level' },
      default: 'moderate',
    },
    trackingType: {
      type: String,
      enum: { values: TRACKING_TYPES, message: 'Tracking type must be yes-no or measurable' },
      default: 'yes-no',
    },
    targetValue: {
      type: Number,
      min: [1, 'Target must be at least 1'],
      max: [100000, 'Target is too large'],
      default: 1,
    },
    targetUnit: {
      type: String,
      trim: true,
      default: 'times',
      maxlength: [30, 'Unit must be at most 30 characters'],
    },
    frequency: {
      type: String,
      enum: { values: FREQUENCIES, message: 'Invalid frequency' },
      default: 'every-day',
    },
    scheduledDays: {
      type: [Number],
      default: [0, 1, 2, 3, 4, 5, 6],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0 && arr.every((d) => d >= 0 && d <= 6),
        message: 'Select at least one valid day of the week',
      },
    },
    reminderEnabled: { type: Boolean, default: false },
    reminderTime: {
      type: String,
      default: '08:00',
      validate: {
        validator: (v) => !v || /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
        message: 'Reminder time must be HH:MM',
      },
    },
    reminderSnoozedUntil: { type: Date, default: null },
    startDate: { type: Date, default: null },
    personalNotes: { type: String, trim: true, default: '', maxlength: 1000 },
    isActive: { type: Boolean, default: true },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Habit = mongoose.model('Habit', habitSchema);

module.exports = Habit;
module.exports.TRACKING_TYPES = TRACKING_TYPES;
module.exports.FREQUENCIES = FREQUENCIES;
