const express = require('express');
const router = express.Router();
const { getAllBudgets, getBudgetById, createBudget, updateBudget, deleteBudget, getBudgetStats, getBudgetStatsById } = require('../controllers/budget.controller');
const { authenticate } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roleCheck');

router.use(authenticate);

router.get('/', getAllBudgets);
router.get('/stats', getBudgetStats);
router.get('/:id/stats', getBudgetStatsById);
router.get('/:id', getBudgetById);
router.post('/', requireRoles('Admin', 'Finance Officer'), createBudget);
router.put('/:id', requireRoles('Admin', 'Finance Officer'), updateBudget);
router.delete('/:id', requireRoles('Admin'), deleteBudget);

module.exports = router;
