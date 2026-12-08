const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      minlength: [2, 'Category name must be at least 2 characters'],
      maxlength: [30, 'Category name must be at most 30 characters'],
    },
    color: {
      type: String,
      default: '#4f46e5',
      validate: {
        validator: (v) => /^#[0-9a-fA-F]{6}$/.test(v),
        message: 'Color must be a hex code like #4f46e5',
      },
    },
  },
  { timestamps: true }
);

categorySchema.index({ owner: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Category', categorySchema);
