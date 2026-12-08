// Run: npm run seed   (clears existing category, task, and habit log data, then adds sample records)
require('dotenv').config();
const { randomBytes } = require('crypto');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Category = require('./models/Category');
const Task = require('./models/Task');
const HabitLog = require('./models/HabitLog');
const { hashPassword } = require('./utils/auth');

async function run() {
  await connectDB();
  await Promise.all([Category.deleteMany({}), Task.deleteMany({}), HabitLog.deleteMany({})]);
  const demoEmail = `demo-${Date.now()}@taskify.local`;
  const demoPassword = randomBytes(12).toString('base64url');
  const demoUser = await User.create({
    name: 'Taskify Demo',
    email: demoEmail,
    passwordHash: await hashPassword(demoPassword),
  });

  const [school, work, health, personal] = await Category.insertMany([
    { owner: demoUser._id, name: 'School', color: '#4f46e5' },
    { owner: demoUser._id, name: 'Work', color: '#0891b2' },
    { owner: demoUser._id, name: 'Health', color: '#16a34a' },
    { owner: demoUser._id, name: 'Personal', color: '#db2777' },
  ]);

  const today = new Date();
  const dueToday = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));

  const tasks = await Task.insertMany([
    { owner: demoUser._id, title: 'Finish DCIT 26 final project', description: 'React + Express + MongoDB', type: 'task', category: school._id, status: 'in-progress', dueDate: dueToday },
    { owner: demoUser._id, title: 'Review Data Structures notes', type: 'task', category: school._id, status: 'pending' },
    { owner: demoUser._id, title: 'Submit part-time work report', type: 'task', category: work._id, status: 'done', dueDate: dueToday },
    { owner: demoUser._id, title: 'Buy groceries', type: 'task', category: personal._id, status: 'pending' },
    { owner: demoUser._id, title: 'Drink 8 glasses of water', type: 'habit', category: health._id },
    { owner: demoUser._id, title: 'Read for 20 minutes', type: 'habit', category: personal._id },
    { owner: demoUser._id, title: 'Morning stretch', type: 'habit', category: health._id },
  ]);

  // One habit already completed today
  const habit = tasks.find((t) => t.title === 'Drink 8 glasses of water');
  await HabitLog.create({ owner: demoUser._id, task: habit._id, date: dueToday, completed: true });

  console.log(`Seeded ${tasks.length} items in 4 categories`);
  console.log(`Demo login: ${demoEmail}`);
  console.log(`Demo password: ${demoPassword}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
