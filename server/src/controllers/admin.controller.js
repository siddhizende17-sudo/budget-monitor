const User = require('../models/User');
const Department = require('../models/Department');
const AuditLog = require('../models/AuditLog');
const ThresholdConfig = require('../models/ThresholdConfig');
const Budget = require('../models/Budget');
const Alert = require('../models/Alert');
const { logAudit } = require('../middleware/auditLogger');
const { runFullAnomalySweep } = require('../services/anomalyDetection.service');
const { applyCurrentSpendTotals } = require('../services/budgetMetrics.service');

// --- Users ---
const getUsers = async (req, res, next) => {
  try {
    const { role, departmentId, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (departmentId) filter.departmentId = departmentId;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [users, total] = await Promise.all([
      User.find(filter).populate('departmentId', 'name code').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(filter),
    ]);
    res.json({ success: true, data: { users, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) } });
  } catch (err) { next(err); }
};

const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, departmentId } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'Name, email, password, and role are required.', code: 'VALIDATION_ERROR' });
    }
    if (role !== 'Admin' && !departmentId) {
      return res.status(400).json({ success: false, message: 'Department is required for non-Admin users.', code: 'VALIDATION_ERROR' });
    }
    const user = await User.create({ name, email, password, role, departmentId: role === 'Admin' ? undefined : departmentId });
    await logAudit({ action: 'CREATE', entity: 'User', entityId: user._id, performedBy: req.user, description: `User "${name}" (${role}) created`, req });
    res.status(201).json({ success: true, message: 'User created successfully.', data: { user } });
  } catch (err) { next(err); }
};

const updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.', code: 'USER_NOT_FOUND' });
    const before = user.toJSON();
    const allowed = ['name', 'role', 'departmentId', 'isActive'];
    allowed.forEach((f) => { if (req.body[f] !== undefined) user[f] = req.body[f]; });
    await user.save();
    await logAudit({ action: 'UPDATE', entity: 'User', entityId: user._id, performedBy: req.user, before, after: user.toJSON(), description: `User "${user.name}" updated`, req });
    res.json({ success: true, message: 'User updated.', data: { user } });
  } catch (err) { next(err); }
};

const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.', code: 'USER_NOT_FOUND' });
    await User.findByIdAndDelete(req.params.id);
    await logAudit({ action: 'DELETE', entity: 'User', entityId: user._id, performedBy: req.user, description: `User "${user.name}" deleted`, req });
    res.json({ success: true, message: 'User deleted.' });
  } catch (err) { next(err); }
};

// --- Departments ---
const getDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find({}).populate('headUserId', 'name email').sort({ name: 1 });
    res.json({ success: true, data: { departments } });
  } catch (err) { next(err); }
};

const createDepartment = async (req, res, next) => {
  try {
    const { name, code, description, headUserId } = req.body;
    if (!name || !code) return res.status(400).json({ success: false, message: 'Name and code are required.', code: 'VALIDATION_ERROR' });
    const dept = await Department.create({ name, code, description, headUserId });
    await logAudit({ action: 'CREATE', entity: 'Department', entityId: dept._id, performedBy: req.user, after: dept.toObject(), description: `Department "${name}" created`, req });
    res.status(201).json({ success: true, message: 'Department created.', data: { department: dept } });
  } catch (err) { next(err); }
};

const updateDepartment = async (req, res, next) => {
  try {
    const dept = await Department.findById(req.params.id);
    if (!dept) return res.status(404).json({ success: false, message: 'Department not found.', code: 'DEPT_NOT_FOUND' });
    const before = dept.toObject();
    ['name', 'description', 'headUserId', 'isActive'].forEach((f) => { if (req.body[f] !== undefined) dept[f] = req.body[f]; });
    await dept.save();
    await logAudit({ action: 'UPDATE', entity: 'Department', entityId: dept._id, performedBy: req.user, before, after: dept.toObject(), description: `Department "${dept.name}" updated`, req });
    res.json({ success: true, message: 'Department updated.', data: { department: dept } });
  } catch (err) { next(err); }
};

// --- Threshold Config ---
const getThresholds = async (req, res, next) => {
  try {
    let config = await ThresholdConfig.findOne({ name: 'Default' });
    if (!config) config = await ThresholdConfig.create({ name: 'Default' });
    res.json({ success: true, data: { config } });
  } catch (err) { next(err); }
};

const updateThresholds = async (req, res, next) => {
  try {
    const { underUtilizationThreshold, periodElapsedThreshold, overspendingThreshold, spikeMultiplier, spikeLookbackDays } = req.body;
    let config = await ThresholdConfig.findOne({ name: 'Default' });
    if (!config) config = new ThresholdConfig({ name: 'Default' });
    const before = config.toObject();

    if (underUtilizationThreshold !== undefined) config.underUtilizationThreshold = underUtilizationThreshold;
    if (periodElapsedThreshold !== undefined) config.periodElapsedThreshold = periodElapsedThreshold;
    if (overspendingThreshold !== undefined) config.overspendingThreshold = overspendingThreshold;
    if (spikeMultiplier !== undefined) config.spikeMultiplier = spikeMultiplier;
    if (spikeLookbackDays !== undefined) config.spikeLookbackDays = spikeLookbackDays;
    config.updatedBy = req.user._id;
    await config.save();

    await logAudit({ action: 'THRESHOLD_CHANGED', entity: 'ThresholdConfig', entityId: config._id, performedBy: req.user, before, after: config.toObject(), description: 'Anomaly detection thresholds updated', req });
    res.json({ success: true, message: 'Thresholds updated successfully.', data: { config } });
  } catch (err) { next(err); }
};

// --- Audit Logs ---
const getAuditLogs = async (req, res, next) => {
  try {
    const { entity, action, performedBy, departmentId, startDate, endDate, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (entity) filter.entity = entity;
    if (action) filter.action = action;
    if (performedBy) filter.performedBy = performedBy;
    if (departmentId) filter.departmentId = departmentId;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [logs, total] = await Promise.all([
      AuditLog.find(filter).populate('performedBy', 'name role').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      AuditLog.countDocuments(filter),
    ]);
    res.json({ success: true, data: { logs, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) } });
  } catch (err) { next(err); }
};

// --- Platform Stats (Admin Dashboard) ---
const getPlatformStats = async (req, res, next) => {
  try {
    const [budgets, totalUsers, openAlerts, alertsByType] = await Promise.all([
      Budget.find({ status: 'Active' }).select('_id allocatedAmount').lean(),
      User.countDocuments({ isActive: true }),
      Alert.countDocuments({ status: 'Open' }),
      Alert.aggregate([{ $group: { _id: '$alertType', count: { $sum: 1 } } }]),
    ]);

    const currentBudgets = await applyCurrentSpendTotals(budgets);
    const stats = currentBudgets.reduce((totals, budget) => ({
      totalAllocated: totals.totalAllocated + budget.allocatedAmount,
      totalSpent: totals.totalSpent + budget.totalSpent,
    }), { totalAllocated: 0, totalSpent: 0 });
    stats.overallUtilization = stats.totalAllocated > 0 ? ((stats.totalSpent / stats.totalAllocated) * 100).toFixed(1) : 0;

    res.json({ success: true, data: { totalBudgets: currentBudgets.length, totalUsers, openAlerts, ...stats, alertsByType } });
  } catch (err) { next(err); }
};

// --- Trigger manual sweep ---
const triggerAnomalySweep = async (req, res, next) => {
  try {
    setImmediate(() => runFullAnomalySweep());
    res.json({ success: true, message: 'Anomaly detection sweep triggered.' });
  } catch (err) { next(err); }
};

module.exports = { getUsers, createUser, updateUser, deleteUser, getDepartments, createDepartment, updateDepartment, getThresholds, updateThresholds, getAuditLogs, getPlatformStats, triggerAnomalySweep };
