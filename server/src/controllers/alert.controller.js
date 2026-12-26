const Alert = require('../models/Alert');
const Budget = require('../models/Budget');
const { logAudit } = require('../middleware/auditLogger');

const getDepartmentId = (department) => department?._id?.toString() || department?.toString();

const canAccessAlert = (alert, user) =>
  user.role === 'Admin' || getDepartmentId(alert.departmentId) === getDepartmentId(user.departmentId);

const getAllAlerts = async (req, res, next) => {
  try {
    const { status, alertType, severityLevel, departmentId, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (req.user.role !== 'Admin') {
      filter.departmentId = req.user.departmentId?._id || req.user.departmentId;
    } else if (departmentId) {
      filter.departmentId = departmentId;
    }

    if (status) filter.status = status;
    if (alertType) filter.alertType = alertType;
    if (severityLevel) filter.severityLevel = severityLevel;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [alerts, total] = await Promise.all([
      Alert.find(filter)
        .populate('departmentId', 'name code')
        .populate('budgetId', 'title financialYear')
        .populate('acknowledgedBy', 'name role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Alert.countDocuments(filter),
    ]);

    res.json({ success: true, data: { alerts, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) } });
  } catch (err) { next(err); }
};

const getAlertSummary = async (req, res, next) => {
  try {
    const { financialYear } = req.query;
    const filter = {};
    if (req.user.role !== 'Admin') filter.departmentId = req.user.departmentId?._id || req.user.departmentId;
    if (financialYear) {
      const budgetFilter = { financialYear, status: 'Active' };
      if (filter.departmentId) budgetFilter.departmentId = filter.departmentId;
      const budgetIds = await Budget.distinct('_id', budgetFilter);
      filter.budgetId = { $in: budgetIds };
    }

    const [byType, bySeverity, openCount] = await Promise.all([
      Alert.aggregate([{ $match: filter }, { $group: { _id: '$alertType', count: { $sum: 1 } } }]),
      Alert.aggregate([{ $match: filter }, { $group: { _id: '$severityLevel', count: { $sum: 1 } } }]),
      Alert.countDocuments({ ...filter, status: 'Open' }),
    ]);

    res.json({ success: true, data: { byType, bySeverity, openCount } });
  } catch (err) { next(err); }
};

const acknowledgeAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) return res.status(404).json({ success: false, message: 'Alert not found.', code: 'ALERT_NOT_FOUND' });
    if (!canAccessAlert(alert, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied to this department alert.', code: 'RBAC_DEPARTMENT_MISMATCH' });
    }

    alert.status = 'Acknowledged';
    alert.acknowledgedBy = req.user._id;
    alert.acknowledgedAt = new Date();
    await alert.save();

    await logAudit({ action: 'ALERT_ACKNOWLEDGED', entity: 'Alert', entityId: alert._id, performedBy: req.user, departmentId: alert.departmentId, description: `Alert acknowledged`, req });
    res.json({ success: true, message: 'Alert acknowledged.', data: { alert } });
  } catch (err) { next(err); }
};

const resolveAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) return res.status(404).json({ success: false, message: 'Alert not found.', code: 'ALERT_NOT_FOUND' });
    if (!canAccessAlert(alert, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied to this department alert.', code: 'RBAC_DEPARTMENT_MISMATCH' });
    }

    alert.status = 'Resolved';
    alert.resolvedBy = req.user._id;
    alert.resolvedAt = new Date();
    alert.resolutionNotes = req.body.notes || '';
    await alert.save();

    await logAudit({ action: 'UPDATE', entity: 'Alert', entityId: alert._id, performedBy: req.user, departmentId: alert.departmentId, description: `Alert resolved`, req });
    res.json({ success: true, message: 'Alert resolved.', data: { alert } });
  } catch (err) { next(err); }
};

module.exports = { getAllAlerts, getAlertSummary, acknowledgeAlert, resolveAlert };
