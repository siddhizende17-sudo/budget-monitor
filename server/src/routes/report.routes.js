const express = require('express');
const router = express.Router();
const { generateCSV, generatePDF, getDashboardReport } = require('../controllers/report.controller');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/csv', generateCSV);
router.get('/pdf', generatePDF);
router.get('/dashboard', getDashboardReport);

module.exports = router;
