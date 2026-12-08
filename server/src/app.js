const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const taskRoutes = require('./routes/taskRoutes');
const habitRoutes = require('./routes/habitRoutes');
const xpRoutes = require('./routes/xpRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const habitLogRoutes = require('./routes/habitLogRoutes');
const authRoutes = require('./routes/authRoutes');
const onboardingRoutes = require('./routes/onboardingRoutes');
const requireAuth = require('./middleware/requireAuth');
const { getStatistics, getSummary } = require('./controllers/summaryController');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '512kb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/tasks', requireAuth, taskRoutes);
app.use('/api/habits', requireAuth, habitRoutes);
app.use('/api/xp', requireAuth, xpRoutes);
app.use('/api/categories', requireAuth, categoryRoutes);
app.use('/api/habit-logs', requireAuth, habitLogRoutes);
app.use('/api/onboarding', requireAuth, onboardingRoutes);
app.get('/api/summary', requireAuth, getSummary);
app.get('/api/statistics', requireAuth, getStatistics);
app.use('/api', notFound);

// Optional: serve the built React app in production (single deployment)
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.use((req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use(errorHandler);

module.exports = app;
