const path = require('path');
const fs = require('fs');
const Expenditure = require('../models/Expenditure');
const Budget = require('../models/Budget');
const { logAudit } = require('../middleware/auditLogger');
const { runAnomalyChecksForExpenditure } = require('../services/anomalyDetection.service');

const getDepartmentId = (department) => department?._id?.toString() || department?.toString();

const getAllExpenditures = async (req, res, next) => {
  try {
    const { budgetId, departmentId, category, startDate, endDate, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (req.user.role !== 'Admin') {
      filter.departmentId = req.user.departmentId?._id || req.user.departmentId;
    } else if (departmentId) {
      filter.departmentId = departmentId;
    }

    if (budgetId) filter.budgetId = budgetId;
    if (category) filter.expenseCategory = category;
    if (startDate || endDate) {
      filter.transactionDate = {};
      if (startDate) filter.transactionDate.$gte = new Date(startDate);
      if (endDate) filter.transactionDate.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [expenditures, total] = await Promise.all([
      Expenditure.find(filter)
        .populate('budgetId', 'title financialYear allocatedAmount')
        .populate('departmentId', 'name code')
        .populate('recordedBy', 'name role')
        .sort({ transactionDate: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Expenditure.countDocuments(filter),
    ]);

    res.json({ success: true, data: { expenditures, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) } });
  } catch (err) { next(err); }
};

const downloadExpenditureDocument = async (req, res, next) => {
  try {
    const expenditure = await Expenditure.findById(req.params.id);
    if (!expenditure) {
      return res.status(404).json({ success: false, message: 'Expenditure not found.', code: 'EXPENDITURE_NOT_FOUND' });
    }
    if (req.user.role !== 'Admin' && getDepartmentId(req.user.departmentId) !== getDepartmentId(expenditure.departmentId)) {
      return res.status(403).json({ success: false, message: 'Access denied.', code: 'RBAC_DEPARTMENT_MISMATCH' });
    }
    if (!expenditure.supportingDocumentRef) {
      return res.status(404).json({ success: false, message: 'No supporting document is attached.', code: 'DOCUMENT_NOT_FOUND' });
    }

    const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', '..', 'uploads'));
    const documentPath = path.resolve(expenditure.supportingDocumentRef);
    const relativePath = path.relative(uploadDir, documentPath);
    if (!relativePath || relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
      return res.status(404).json({ success: false, message: 'Supporting document is unavailable.', code: 'DOCUMENT_NOT_FOUND' });
    }
    if (!fs.existsSync(documentPath)) {
      return res.status(404).json({ success: false, message: 'Supporting document is unavailable.', code: 'DOCUMENT_NOT_FOUND' });
    }

    return res.download(documentPath, expenditure.supportingDocumentName || path.basename(documentPath), (err) => {
      if (err) next(err);
    });
  } catch (err) { next(err); }
};

const getExpenditureById = async (req, res, next) => {
  try {
    const exp = await Expenditure.findById(req.params.id)
      .populate('budgetId', 'title financialYear allocatedAmount periodStartDate periodEndDate')
      .populate('departmentId', 'name code')
      .populate('recordedBy', 'name role email');
    if (!exp) return res.status(404).json({ success: false, message: 'Expenditure not found.', code: 'EXPENDITURE_NOT_FOUND' });

    if (req.user.role !== 'Admin') {
      const userDeptId = req.user.departmentId?._id?.toString() || req.user.departmentId?.toString();
      if (exp.departmentId._id.toString() !== userDeptId) {
        return res.status(403).json({ success: false, message: 'Access denied.', code: 'RBAC_DEPARTMENT_MISMATCH' });
      }
    }
    res.json({ success: true, data: { expenditure: exp } });
  } catch (err) { next(err); }
};

const createExpenditure = async (req, res, next) => {
  try {
    const { budgetId, departmentId, transactionDate, amountSpent, expenseCategory, description, vendorName, invoiceNumber, notes } = req.body;

    if (!budgetId || !departmentId || !transactionDate || !amountSpent || !expenseCategory || !description) {
      return res.status(400).json({ success: false, message: 'Missing required fields.', code: 'VALIDATION_ERROR' });
    }
    if (parseFloat(amountSpent) <= 0) {
      return res.status(400).json({ success: false, message: 'Amount spent must be greater than 0.', code: 'INVALID_AMOUNT' });
    }

    const budget = await Budget.findById(budgetId);
    if (!budget) return res.status(404).json({ success: false, message: 'Budget not found.', code: 'BUDGET_NOT_FOUND' });
    if (budget.status !== 'Active') {
      return res.status(400).json({ success: false, message: 'Cannot record expenditure against an inactive budget.', code: 'BUDGET_INACTIVE' });
    }
    const budgetDepartmentId = getDepartmentId(budget.departmentId);
    if (departmentId.toString() !== budgetDepartmentId) {
      return res.status(400).json({ success: false, message: 'Expenditure department must match the budget department.', code: 'BUDGET_DEPARTMENT_MISMATCH' });
    }
    if (req.user.role !== 'Admin' && getDepartmentId(req.user.departmentId) !== budgetDepartmentId) {
      return res.status(403).json({ success: false, message: 'You can only record expenditures for your department.', code: 'RBAC_DEPARTMENT_MISMATCH' });
    }

    const expData = {
      budgetId, departmentId: budget.departmentId, transactionDate: new Date(transactionDate),
      amountSpent: parseFloat(amountSpent), expenseCategory, description,
      vendorName, invoiceNumber, notes, recordedBy: req.user._id,
    };

    if (req.file) {
      expData.supportingDocumentRef = req.file.path;
      expData.supportingDocumentName = req.file.originalname;
    }

    const expenditure = await Expenditure.create(expData);
    await logAudit({ action: 'CREATE', entity: 'Expenditure', entityId: expenditure._id, performedBy: req.user, departmentId, after: expenditure.toObject(), description: `Expenditure of ₹${amountSpent} recorded`, req });

    // Trigger anomaly detection on-write
    setImmediate(() => runAnomalyChecksForExpenditure(expenditure));

    const populated = await Expenditure.findById(expenditure._id)
      .populate('budgetId', 'title financialYear')
      .populate('departmentId', 'name code')
      .populate('recordedBy', 'name role');
    res.status(201).json({ success: true, message: 'Expenditure recorded successfully.', data: { expenditure: populated } });
  } catch (err) { next(err); }
};

const updateExpenditure = async (req, res, next) => {
  try {
    const exp = await Expenditure.findById(req.params.id);
    if (!exp) return res.status(404).json({ success: false, message: 'Expenditure not found.', code: 'EXPENDITURE_NOT_FOUND' });
    if (req.user.role !== 'Admin' && getDepartmentId(req.user.departmentId) !== getDepartmentId(exp.departmentId)) {
      return res.status(403).json({ success: false, message: 'You can only manage expenditures for your department.', code: 'RBAC_DEPARTMENT_MISMATCH' });
    }

    const before = exp.toObject();
    const allowed = ['amountSpent', 'expenseCategory', 'description', 'vendorName', 'invoiceNumber', 'notes', 'transactionDate'];
    allowed.forEach((f) => { if (req.body[f] !== undefined) exp[f] = req.body[f]; });

    if (req.body.amountSpent !== undefined && (!Number.isFinite(Number(req.body.amountSpent)) || Number(req.body.amountSpent) <= 0)) {
      return res.status(400).json({ success: false, message: 'Amount spent must be greater than 0.', code: 'INVALID_AMOUNT' });
    }
    if (req.file) {
      exp.supportingDocumentRef = req.file.path;
      exp.supportingDocumentName = req.file.originalname;
    }

    await exp.save();
    await logAudit({ action: 'UPDATE', entity: 'Expenditure', entityId: exp._id, performedBy: req.user, departmentId: exp.departmentId, before, after: exp.toObject(), description: `Expenditure updated`, req });

    setImmediate(() => runAnomalyChecksForExpenditure(exp));

    const populated = await Expenditure.findById(exp._id).populate('budgetId', 'title financialYear').populate('departmentId', 'name code').populate('recordedBy', 'name role');
    res.json({ success: true, message: 'Expenditure updated successfully.', data: { expenditure: populated } });
  } catch (err) { next(err); }
};

const deleteExpenditure = async (req, res, next) => {
  try {
    const exp = await Expenditure.findById(req.params.id);
    if (!exp) return res.status(404).json({ success: false, message: 'Expenditure not found.', code: 'EXPENDITURE_NOT_FOUND' });
    if (req.user.role !== 'Admin' && getDepartmentId(req.user.departmentId) !== getDepartmentId(exp.departmentId)) {
      return res.status(403).json({ success: false, message: 'You can only manage expenditures for your department.', code: 'RBAC_DEPARTMENT_MISMATCH' });
    }

    const before = exp.toObject();
    if (exp.supportingDocumentRef && fs.existsSync(exp.supportingDocumentRef)) {
      fs.unlinkSync(exp.supportingDocumentRef);
    }
    await Expenditure.findByIdAndDelete(req.params.id);
    await logAudit({ action: 'DELETE', entity: 'Expenditure', entityId: exp._id, performedBy: req.user, departmentId: exp.departmentId, before, description: `Expenditure deleted`, req });

    const budget = await Budget.findById(exp.budgetId);
    if (budget) setImmediate(() => runAnomalyChecksForExpenditure({ ...exp.toObject(), budgetId: budget }));

    res.json({ success: true, message: 'Expenditure deleted successfully.' });
  } catch (err) { next(err); }
};

const getCategoryBreakdown = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role !== 'Admin') filter.departmentId = req.user.departmentId?._id || req.user.departmentId;
    if (req.query.departmentId && req.user.role === 'Admin') filter.departmentId = req.query.departmentId;
    if (req.query.budgetId) filter.budgetId = req.query.budgetId;

    const breakdown = await Expenditure.aggregate([
      { $match: { ...filter, status: { $ne: 'Rejected' } } },
      { $group: { _id: '$expenseCategory', total: { $sum: '$amountSpent' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]);
    res.json({ success: true, data: { breakdown } });
  } catch (err) { next(err); }
};

module.exports = { getAllExpenditures, getExpenditureById, downloadExpenditureDocument, createExpenditure, updateExpenditure, deleteExpenditure, getCategoryBreakdown };
