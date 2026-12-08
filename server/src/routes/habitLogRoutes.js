const express = require('express');
const c = require('../controllers/habitLogController');

const router = express.Router();
router.route('/').get(c.getLogs).put(c.setLog);

module.exports = router;
