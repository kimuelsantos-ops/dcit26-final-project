const express = require('express');
const c = require('../controllers/habitController');

const router = express.Router();
router.post('/estimate-difficulty', c.estimateHabitDifficulty);
router.route('/').get(c.getHabits).post(c.createHabit);
router.route('/:id').get(c.getHabitById).put(c.updateHabit).patch(c.updateHabit).delete(c.deleteHabit);
router.post('/:id/check-in', c.checkInHabit);
router.post('/:id/snooze', c.snoozeReminder);

module.exports = router;
