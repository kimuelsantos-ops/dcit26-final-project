const express = require('express');
const c = require('../controllers/xpController');

const router = express.Router();
router.get('/history', c.getXpHistory);

module.exports = router;
