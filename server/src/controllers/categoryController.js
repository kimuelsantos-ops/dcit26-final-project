const Category = require('../models/Category');
const Task = require('../models/Task');
const Habit = require('../models/Habit');
const { idIsValid, pickAllowed } = require('./helpers');

const FIELDS = ['name', 'color'];

// GET /api/categories
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ owner: req.user._id }).sort({ name: 1 }).lean();
    // Item count per category across both Tasks and Habits
    const [taskCounts, habitCounts] = await Promise.all([
      Task.aggregate([
        { $match: { owner: req.user._id, type: { $ne: 'habit' } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
      Habit.aggregate([
        { $match: { owner: req.user._id } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);
    const map = new Map();
    for (const c of [...taskCounts, ...habitCounts]) {
      const k = String(c._id);
      map.set(k, (map.get(k) || 0) + c.count);
    }
    res.status(200).json(categories.map((c) => ({ ...c, itemCount: map.get(String(c._id)) || 0 })));
  } catch (err) {
    next(err);
  }
};

// GET /api/categories/:id
exports.getCategoryById = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid category ID' });
    const category = await Category.findOne({ _id: req.params.id, owner: req.user._id });
    if (!category) return res.status(404).json({ message: 'Category not found' });
    res.status(200).json(category);
  } catch (err) {
    next(err);
  }
};

// POST /api/categories
exports.createCategory = async (req, res, next) => {
  try {
    const category = await Category.create({ ...pickAllowed(req.body, FIELDS), owner: req.user._id });
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
};

// PUT/PATCH /api/categories/:id
exports.updateCategory = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid category ID' });
    const data = pickAllowed(req.body, FIELDS);
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }
    const category = await Category.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, data, {
      new: true,
      runValidators: true,
    });
    if (!category) return res.status(404).json({ message: 'Category not found' });
    res.status(200).json(category);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/categories/:id  (disallowed if it still contains tasks or habits)
exports.deleteCategory = async (req, res, next) => {
  try {
    if (!idIsValid(req.params.id)) return res.status(400).json({ message: 'Invalid category ID' });
    const category = await Category.findOne({ _id: req.params.id, owner: req.user._id });
    if (!category) return res.status(404).json({ message: 'Category not found' });

    const [taskCount, habitCount] = await Promise.all([
      Task.countDocuments({ owner: req.user._id, category: category._id, type: { $ne: 'habit' } }),
      Habit.countDocuments({ owner: req.user._id, category: category._id }),
    ]);
    const inUse = taskCount + habitCount;
    if (inUse > 0) {
      return res.status(400).json({
        message: `Cannot delete "${category.name}" because it still has ${inUse} item(s). Move or delete them first.`,
      });
    }
    await category.deleteOne();
    res.status(200).json({ message: 'Category deleted', id: req.params.id });
  } catch (err) {
    next(err);
  }
};
