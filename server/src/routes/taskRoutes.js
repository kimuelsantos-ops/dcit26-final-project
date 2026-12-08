const express = require('express');
const c = require('../controllers/taskController');

const router = express.Router();
router.post('/estimate-difficulty', c.estimateTaskDifficulty);
router.route('/').get(c.getTasks).post(c.createTask);
router.route('/:id').get(c.getTaskById).put(c.updateTask).patch(c.updateTask).delete(c.deleteTask);
router.post('/:id/complete', c.completeTask);
router.post('/:id/subtasks', c.addSubtask);
router.patch('/:id/subtasks/:subId', c.updateSubtask);
router.delete('/:id/subtasks/:subId', c.deleteSubtask);

module.exports = router;
