const mongoose = require('mongoose');

const DIFFICULTIES = ['very-easy', 'easy', 'moderate', 'hard', 'very-hard'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const STATUSES = ['pending', 'in-progress', 'completed', 'overdue'];

const subtaskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Subtask title is required'],
      trim: true,
      minlength: [2, 'Subtask must be at least 2 characters'],
      maxlength: [120, 'Subtask must be at most 120 characters'],
    },
    isCompleted: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title must be at most 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Description must be at most 1000 characters'],
    },
    type: { type: String, default: 'task' },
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
    priority: {
      type: String,
      enum: { values: PRIORITIES, message: 'Priority must be low, medium, high, or urgent' },
      default: 'medium',
    },
    status: {
      type: String,
      enum: { values: [...STATUSES, 'done'], message: 'Invalid task status' },
      default: 'pending',
    },
    startDate: { type: Date, default: null },
    dueDate: { type: Date, default: null },
    estimatedDuration: { type: Number, min: 1, max: 10080, default: null },
    personalNotes: { type: String, trim: true, default: '', maxlength: 1000 },
    subtasks: { type: [subtaskSchema], default: [] },
    completionDate: { type: Date, default: null },
    actualDuration: { type: String, trim: true, default: '' },
    actualDifficulty: {
      type: String,
      enum: { values: ['', ...DIFFICULTIES], message: 'Invalid actual difficulty' },
      default: '',
    },
    satisfaction: { type: Number, min: 1, max: 5, default: null },
    completionNote: { type: String, trim: true, default: '', maxlength: 500 },
    evidenceUrl: { type: String, default: '' },
    xpAwarded: { type: Number, default: 0 },
    xpClaimed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Task = mongoose.model('Task', taskSchema);

module.exports = Task;
module.exports.DIFFICULTIES = DIFFICULTIES;
module.exports.PRIORITIES = PRIORITIES;
module.exports.STATUSES = STATUSES;
