const Task = require('../models/Task');
const HabitLog = require('../models/HabitLog');
const { parseDay } = require('../utils/date');
const { idIsValid } = require('./helpers');

// GET /api/habit-logs?task=&date=
exports.getLogs = async (req, res, next) => {
  try {
    const { task, date } = req.query;
    const filter = { owner: req.user._id };
    if (task) {
      if (!idIsValid(task)) return res.status(400).json({ message: 'Invalid task ID' });
      filter.task = task;
    }
    if (date) {
      const day = parseDay(String(date));
      if (!day) return res.status(400).json({ message: 'Invalid date. Use YYYY-MM-DD' });
      filter.date = day;
    }
    const logs = await HabitLog.find(filter).sort({ date: -1 });
    res.status(200).json(logs);
  } catch (err) {
    next(err);
  }
};

// PUT /api/habit-logs   body: { task, date: "YYYY-MM-DD", completed }
// Upsert: creates a log if none exists yet, or updates the existing one for that day.
exports.setLog = async (req, res, next) => {
  try {
    const { task, date, completed } = req.body || {};
    if (!idIsValid(task)) return res.status(400).json({ message: 'Invalid task ID' });
    const day = parseDay(String(date));
    if (!day) return res.status(400).json({ message: 'Invalid date. Use YYYY-MM-DD' });
    if (typeof completed !== 'boolean') {
      return res.status(400).json({ message: 'completed must be true or false' });
    }

    const habit = await Task.findOne({ _id: task, owner: req.user._id });
    if (!habit) return res.status(404).json({ message: 'Task not found' });
    if (habit.type !== 'habit') {
      return res.status(400).json({ message: 'Only habits can have daily logs' });
    }

    const log = await HabitLog.findOneAndUpdate(
      { owner: req.user._id, task, date: day },
      { $set: { completed }, $setOnInsert: { owner: req.user._id } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.status(200).json(log);
  } catch (err) {
    next(err);
  }
};
