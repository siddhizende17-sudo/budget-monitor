const Budget = require('../models/Budget');
const Expenditure = require('../models/Expenditure');
const { logAudit } = require('../middleware/auditLogger');
const { runAnomalyChecksForBudget } = require('../services/anomalyDetection.service');
const { applyCurrentSpendTotals, getBudgetSpendTotals } = require('../services/budgetMetrics.service');

const getDepartmentId = (department) => department?._id?.toString() || department?.toString();

/**
 * Budget Controller — full CRUD with RBAC enforcement
 * Only Admin/Finance Officer can create/modify budgets
 */

const getAllBudgets = async (req, res, next) => {
  try {
    const { departmentId, financialYear, status, page = 1, limit = 20 } = req.query;
    const filter = {};

    // Scope non-Admin users to their department
    if (req.user.role !== 'Admin') {
      filter.departmentId = req.user.departmentId?._id || req.user.departmentId;
    } else if (departmentId) {
      filter.departmentId = departmentId;
    }

    if (financialYear) filter.financialYear = financialYear;
    if (status) filter.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [budgets, total] = await Promise.all([
      Budget.find(filter)
        .populate('departmentId', 'name code')
        .populate('createdBy', 'name role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Budget.countDocuments(filter),
    ]);
    await applyCurrentSpendTotals(budgets);

    res.json({
      success: true,
      data: { budgets, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) { next(err); }
};

const getBudgetById = async (req, res, next) => {
  try {
    const budget = await Budget.findById(req.params.id)
      .populate('departmentId', 'name code description')
      .populate('createdBy', 'name role email');
    if (!budget) return res.status(404).json({ success: false, message: 'Budget not found.', code: 'BUDGET_NOT_FOUND' });

    // Department access check
    if (req.user.role !== 'Admin') {
      const userDeptId = req.user.departmentId?._id?.toString() || req.user.departmentId?.toString();
      if (budget.departmentId._id.toString() !== userDeptId) {
        return res.status(403).json({ success: false, message: 'Access denied.', code: 'RBAC_DEPARTMENT_MISMATCH' });
      }
    }
    await applyCurrentSpendTotals([budget]);
    res.json({ success: true, data: { budget } });
  } catch (err) { next(err); }
};

const createBudget = async (req, res, next) => {
  try {
    const { title, financialYear, quarter, departmentId, allocatedAmount, allocationDate, periodStartDate, periodEndDate, description } = req.body;

    // Server-side validation
    if (!title || !financialYear || !departmentId || !allocatedAmount || !allocationDate || !periodStartDate || !periodEndDate) {
      return res.status(400).json({ success: false, message: 'Missing required fields.', code: 'VALIDATION_ERROR' });
    }
    if (allocatedAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Allocated amount must be greater than 0.', code: 'INVALID_AMOUNT' });
    }
    if (req.user.role !== 'Admin' && getDepartmentId(req.user.departmentId) !== departmentId.toString()) {
      return res.status(403).json({ success: false, message: 'You can only manage budgets for your department.', code: 'RBAC_DEPARTMENT_MISMATCH' });
    }
    if (new Date(periodEndDate) <= new Date(periodStartDate)) {
      return res.status(400).json({ success: false, message: 'Period end date must be after start date.', code: 'INVALID_DATE_RANGE' });
    }

    const budget = await Budget.create({
      title, financialYear, quarter, departmentId, allocatedAmount,
      allocationDate, periodStartDate, periodEndDate, description, createdBy: req.user._id,
    });

    await logAudit({ action: 'CREATE', entity: 'Budget', entityId: budget._id, performedBy: req.user, departmentId, after: budget.toObject(), description: `Budget "${title}" created`, req });

    const populated = await Budget.findById(budget._id).populate('departmentId', 'name code').populate('createdBy', 'name role');
    res.status(201).json({ success: true, message: 'Budget created successfully.', data: { budget: populated } });
  } catch (err) { next(err); }
};

const updateBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findById(req.params.id);
    if (!budget) return res.status(404).json({ success: false, message: 'Budget not found.', code: 'BUDGET_NOT_FOUND' });

    if (req.user.role !== 'Admin' && getDepartmentId(req.user.departmentId) !== getDepartmentId(budget.departmentId)) {
      return res.status(403).json({ success: false, message: 'You can only manage budgets for your department.', code: 'RBAC_DEPARTMENT_MISMATCH' });
    }

    const before = budget.toObject();
    const allowedUpdates = ['title', 'allocatedAmount', 'periodStartDate', 'periodEndDate', 'status', 'description', 'quarter'];
    allowedUpdates.forEach((field) => { if (req.body[field] !== undefined) budget[field] = req.body[field]; });

    if (req.body.allocatedAmount !== undefined && req.body.allocatedAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Allocated amount must be greater than 0.', code: 'INVALID_AMOUNT' });
    }

    await budget.save();
    await logAudit({ action: 'UPDATE', entity: 'Budget', entityId: budget._id, performedBy: req.user, departmentId: budget.departmentId, before, after: budget.toObject(), description: `Budget "${budget.title}" updated`, req });

    // Re-run anomaly checks after allocation change
    await runAnomalyChecksForBudget(budget);

    const populated = await Budget.findById(budget._id).populate('departmentId', 'name code').populate('createdBy', 'name role');
    res.json({ success: true, message: 'Budget updated successfully.', data: { budget: populated } });
  } catch (err) { next(err); }
};

const deleteBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findById(req.params.id);
    if (!budget) return res.status(404).json({ success: false, message: 'Budget not found.', code: 'BUDGET_NOT_FOUND' });

    const before = budget.toObject();
    await Budget.findByIdAndDelete(req.params.id);
    await logAudit({ action: 'DELETE', entity: 'Budget', entityId: budget._id, performedBy: req.user, departmentId: budget.departmentId, before, description: `Budget "${budget.title}" deleted`, req });

    res.json({ success: true, message: 'Budget deleted successfully.' });
  } catch (err) { next(err); }
};

const getBudgetStats = async (req, res, next) => {
  try {
    const { financialYear } = req.query;
    const filter = { status: 'Active' };
    if (req.user.role !== 'Admin') filter.departmentId = req.user.departmentId?._id || req.user.departmentId;
    if (financialYear) filter.financialYear = financialYear;

    const budgets = await Budget.find(filter).select('_id allocatedAmount').lean();
    const spendTotals = await getBudgetSpendTotals(budgets);
    const totalAllocated = budgets.reduce((sum, budget) => sum + budget.allocatedAmount, 0);
    const totalSpent = budgets.reduce((sum, budget) => sum + (spendTotals.get(budget._id.toString()) || 0), 0);
    const result = {
      totalAllocated,
      totalSpent,
      avgUtilization: totalAllocated > 0 ? (totalSpent / totalAllocated) * 100 : 0,
      count: budgets.length,
    };
    res.json({ success: true, data: { stats: result } });
  } catch (err) { next(err); }
};

const getBudgetStatsById = async (req, res, next) => {
  try {
    const budget = await Budget.findById(req.params.id);
    if (!budget) return res.status(404).json({ success: false, message: 'Budget not found.', code: 'BUDGET_NOT_FOUND' });

    if (req.user.role !== 'Admin' && getDepartmentId(req.user.departmentId) !== getDepartmentId(budget.departmentId)) {
      return res.status(403).json({ success: false, message: 'Access denied.', code: 'RBAC_DEPARTMENT_MISMATCH' });
    }

    const [result] = await Expenditure.aggregate([
      { $match: { budgetId: budget._id, status: { $ne: 'Rejected' } } },
      { $group: { _id: null, totalSpent: { $sum: '$amountSpent' } } },
    ]);
    const totalSpent = result?.totalSpent || 0;
    const utilizationPercentage = budget.allocatedAmount > 0
      ? Math.round((totalSpent / budget.allocatedAmount) * 10000) / 100
      : 0;

    await Budget.updateOne(
      { _id: budget._id },
      { $set: { totalSpent, utilizationPercentage, lastCalculatedAt: new Date() } }
    );

    res.json({
      success: true,
      data: {
        stats: {
          totalAllocated: budget.allocatedAmount,
          totalSpent,
          balance: budget.allocatedAmount - totalSpent,
          utilizationPercentage,
        },
      },
    });
  } catch (err) { next(err); }
};

module.exports = { getAllBudgets, getBudgetById, createBudget, updateBudget, deleteBudget, getBudgetStats, getBudgetStatsById };
