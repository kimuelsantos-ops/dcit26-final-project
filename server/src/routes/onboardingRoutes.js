const express = require('express');
const c = require('../controllers/onboardingController');

const router = express.Router();
router.get('/presets', c.getPresets);
router.post('/complete', c.completeOnboarding);

module.exports = router;
