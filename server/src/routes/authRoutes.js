const express = require('express');
const c = require('../controllers/authController');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();
router.post('/signup', c.signup);
router.post('/login', c.login);
router.post('/logout', c.logout);
router.post('/forgot-password', c.forgotPassword);
router.post('/reset-password', c.resetPassword);
router.get('/me', requireAuth, c.getCurrentUser);
router.patch('/me', requireAuth, c.updateCurrentUser);
router.patch('/password', requireAuth, c.changePassword);
router.get('/sessions', requireAuth, c.getSessions);
router.delete('/sessions', requireAuth, c.revokeOtherSessions);
router.get('/export', requireAuth, c.exportMyData);
router.delete('/me', requireAuth, c.deleteAccount);

module.exports = router;
