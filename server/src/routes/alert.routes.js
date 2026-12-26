const express = require('express');
const router = express.Router();
const { getAllAlerts, getAlertSummary, acknowledgeAlert, resolveAlert } = require('../controllers/alert.controller');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/', getAllAlerts);
router.get('/summary', getAlertSummary);
router.patch('/:id/acknowledge', acknowledgeAlert);
router.patch('/:id/resolve', resolveAlert);

module.exports = router;
