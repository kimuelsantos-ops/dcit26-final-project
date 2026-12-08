const mongoose = require('mongoose');
const Category = require('../models/Category');
const User = require('../models/User');
const Session = require('../models/Session');
const Habit = require('../models/Habit');
const HabitCheckIn = require('../models/HabitCheckIn');
const XpTransaction = require('../models/XpTransaction');

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is missing. Check your .env file.');
  }
  await mongoose.connect(uri);
  await Promise.all([
    Category.init(),
    User.init(),
    Session.init(),
    Habit.init(),
    HabitCheckIn.init(),
    XpTransaction.init(),
  ]);
  const indexes = await Category.collection.indexes();
  const legacyNameIndex = indexes.find(
    (index) => index.unique && index.key.name === 1 && Object.keys(index.key).length === 1
  );
  if (legacyNameIndex) {
    await Category.collection.dropIndex(legacyNameIndex.name);
    console.log('Removed legacy global category-name index');
  }
  console.log('MongoDB connected');
}

module.exports = connectDB;
