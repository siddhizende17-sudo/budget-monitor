const PDFDocument = require('pdfkit');
const { Parser } = require('json2csv');
const Budget = require('../models/Budget');
const Expenditure = require('../models/Expenditure');
const BudgetMetrics = require('../services/budgetMetrics.service');

/**
 * Report Service — generates department-wise financial summaries
 * as PDF or CSV downloadable reports
 */

const getDepartmentReportData = async (departmentId, financialYear, userRole, userDeptId) => {
  const budgetFilter = { status: 'Active' };
  if (departmentId) {
    // RBAC: non-Admin can only get their own dept
    if (userRole !== 'Admin' && departmentId !== userDeptId?.toString()) {
      throw { statusCode: 403, message: 'Access denied to this department report.', code: 'RBAC_DEPARTMENT_MISMATCH' };
    }
    budgetFilter.departmentId = departmentId;
  } else if (userRole !== 'Admin') {
    budgetFilter.departmentId = userDeptId;
  }

  if (financialYear) { budgetFilter.financialYear = financialYear; }

  const budgetRecords = await Budget.find(budgetFilter)
    .populate('departmentId', 'name code')
    .lean();
  const budgets = await BudgetMetrics.applyCurrentSpendTotals(budgetRecords);
  const budgetIds = budgets.map((budget) => budget._id);
  const expenditures = await Expenditure.find({
    budgetId: { $in: budgetIds },
    status: { $ne: 'Rejected' },
  }).populate('departmentId', 'name code').lean();

  // Build department-wise summary
  const deptMap = {};
  budgets.forEach((b) => {
    const deptId = b.departmentId._id.toString();
    if (!deptMap[deptId]) {
      deptMap[deptId] = { deptName: b.departmentId.name, deptCode: b.departmentId.code, budgets: [], totalAllocated: 0, totalSpent: 0 };
    }
    deptMap[deptId].budgets.push(b);
    deptMap[deptId].totalAllocated += b.allocatedAmount;
    deptMap[deptId].totalSpent += b.totalSpent || 0;
  });

  const departmentSummaries = Object.values(deptMap).map((d) => ({
    ...d,
    utilizationPercentage: d.totalAllocated > 0 ? ((d.totalSpent / d.totalAllocated) * 100).toFixed(2) : 0,
    balance: d.totalAllocated - d.totalSpent,
  }));

  const grandTotal = {
    totalAllocated: departmentSummaries.reduce((s, d) => s + d.totalAllocated, 0),
    totalSpent: departmentSummaries.reduce((s, d) => s + d.totalSpent, 0),
  };
  grandTotal.utilizationPercentage = grandTotal.totalAllocated > 0
    ? ((grandTotal.totalSpent / grandTotal.totalAllocated) * 100).toFixed(2) : 0;

  return { departmentSummaries, expenditures, budgets, grandTotal, generatedAt: new Date(), financialYear };
};

const generateCSV = async (req, res, next) => {
  try {
    const { departmentId, financialYear } = req.query;
    const userDeptId = req.user.departmentId?._id || req.user.departmentId;
    const data = await getDepartmentReportData(departmentId, financialYear, req.user.role, userDeptId);

    const rows = data.departmentSummaries.map((d) => ({
      Department: d.deptName,
      Code: d.deptCode,
      'Total Allocated (INR)': d.totalAllocated.toFixed(2),
      'Total Spent (INR)': d.totalSpent.toFixed(2),
      'Balance (INR)': d.balance.toFixed(2),
      'Utilization %': d.utilizationPercentage,
    }));

    const parser = new Parser();
    const csv = parser.parse(rows);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="budget-report-${financialYear || 'all'}-${Date.now()}.csv"`);
    res.send(csv);
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ success: false, message: err.message, code: err.code });
    next(err);
  }
};

const generatePDF = async (req, res, next) => {
  try {
    const { departmentId, financialYear } = req.query;
    const userDeptId = req.user.departmentId?._id || req.user.departmentId;
    const data = await getDepartmentReportData(departmentId, financialYear, req.user.role, userDeptId);

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="budget-report-${financialYear || 'all'}-${Date.now()}.pdf"`);
    doc.pipe(res);

    // Header
    doc.rect(0, 0, 612, 80).fill('#1F3A5F');
    doc.fillColor('white').fontSize(20).font('Helvetica-Bold').text('Budget Utilization Report', 50, 25);
    doc.fontSize(10).font('Helvetica').text(`Financial Year: ${financialYear || 'All Years'} | Generated: ${data.generatedAt.toLocaleDateString('en-IN')}`, 50, 52);
    doc.fillColor('#1E2430');

    // Grand Total Summary
    doc.moveDown(2);
    doc.rect(50, doc.y, 500, 60).fillAndStroke('#F5F7FA', '#3A7373');
    const summaryY = doc.y + 10;
    doc.fillColor('#1F3A5F').fontSize(11).font('Helvetica-Bold').text('Platform Summary', 60, summaryY);
    doc.fontSize(10).font('Helvetica').fillColor('#1E2430')
      .text(`Total Allocated: ₹${data.grandTotal.totalAllocated.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, 60, summaryY + 18)
      .text(`Total Spent: ₹${data.grandTotal.totalSpent.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, 250, summaryY + 18)
      .text(`Overall Utilization: ${data.grandTotal.utilizationPercentage}%`, 430, summaryY + 18);
    doc.moveDown(4);

    // Department Table
    doc.fontSize(13).font('Helvetica-Bold').fillColor('#1F3A5F').text('Department-wise Breakdown');
    doc.moveDown(0.5);

    const tableTop = doc.y;
    const colWidths = [140, 60, 100, 100, 100, 70];
    const headers = ['Department', 'Code', 'Allocated (₹)', 'Spent (₹)', 'Balance (₹)', 'Util %'];
    let xPos = 50;

    doc.rect(50, tableTop, 500, 20).fill('#1F3A5F');
    headers.forEach((h, i) => {
      doc.fillColor('white').fontSize(9).font('Helvetica-Bold').text(h, xPos + 3, tableTop + 5, { width: colWidths[i] - 6 });
      xPos += colWidths[i];
    });

    data.departmentSummaries.forEach((dept, idx) => {
      const rowY = tableTop + 20 + idx * 22;
      if (idx % 2 === 0) doc.rect(50, rowY, 500, 22).fill('#F5F7FA');
      else doc.rect(50, rowY, 500, 22).fill('white');

      const utilPct = parseFloat(dept.utilizationPercentage);
      const utilColor = utilPct < 40 ? '#E0A93A' : utilPct > 100 ? '#C0392B' : '#2E8B57';

      xPos = 50;
      const vals = [dept.deptName, dept.deptCode, dept.totalAllocated.toLocaleString('en-IN', { maximumFractionDigits: 0 }), dept.totalSpent.toLocaleString('en-IN', { maximumFractionDigits: 0 }), dept.balance.toLocaleString('en-IN', { maximumFractionDigits: 0 }), `${dept.utilizationPercentage}%`];
      vals.forEach((v, i) => {
        const color = i === 5 ? utilColor : '#1E2430';
        doc.fillColor(color).fontSize(9).font(i === 5 ? 'Helvetica-Bold' : 'Helvetica').text(v, xPos + 3, rowY + 6, { width: colWidths[i] - 6 });
        xPos += colWidths[i];
      });
    });

    doc.moveDown(2).fontSize(8).fillColor('#888').text('This report is generated by the AI-Based Budget Utilization Monitoring System. All figures are in Indian Rupees (INR).', { align: 'center' });
    doc.end();
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ success: false, message: err.message, code: err.code });
    next(err);
  }
};

const getDashboardReport = async (req, res, next) => {
  try {
    const { financialYear, departmentId } = req.query;
    const userDepartmentId = req.user.departmentId?._id || req.user.departmentId;
    const filter = { status: 'Active' };
    if (req.user.role !== 'Admin') {
      if (departmentId && departmentId.toString() !== userDepartmentId?.toString()) {
        return res.status(403).json({ success: false, message: 'Access denied to this department report.', code: 'RBAC_DEPARTMENT_MISMATCH' });
      }
      filter.departmentId = userDepartmentId;
    } else if (departmentId) {
      filter.departmentId = departmentId;
    }

    const yearFilter = { status: 'Active' };
    if (filter.departmentId) yearFilter.departmentId = filter.departmentId;
    const [financialYears, budgetRecords] = await Promise.all([
      Budget.distinct('financialYear', yearFilter),
      Budget.find({ ...filter, ...(financialYear ? { financialYear } : {}) })
        .populate('departmentId', 'name code')
        .sort({ createdAt: -1 })
        .lean(),
    ]);
    const budgets = await BudgetMetrics.applyCurrentSpendTotals(budgetRecords);
    const budgetIds = budgets.map((budget) => budget._id);

    const departmentMap = new Map();
    for (const budget of budgets) {
      const department = budget.departmentId;
      const departmentIdValue = department._id.toString();
      const summary = departmentMap.get(departmentIdValue) || {
        deptName: department.name,
        deptCode: department.code,
        totalAllocated: 0,
        totalSpent: 0,
        budgetCount: 0,
      };
      summary.totalAllocated += budget.allocatedAmount;
      summary.totalSpent += budget.totalSpent;
      summary.budgetCount += 1;
      departmentMap.set(departmentIdValue, summary);
    }

    const departmentSummaries = Array.from(departmentMap.values()).map((department) => ({
      ...department,
      balance: department.totalAllocated - department.totalSpent,
      utilizationPercentage: department.totalAllocated > 0
        ? Number(((department.totalSpent / department.totalAllocated) * 100).toFixed(2))
        : 0,
    }));
    const grandTotal = departmentSummaries.reduce((total, department) => ({
      totalAllocated: total.totalAllocated + department.totalAllocated,
      totalSpent: total.totalSpent + department.totalSpent,
    }), { totalAllocated: 0, totalSpent: 0 });
    grandTotal.balance = grandTotal.totalAllocated - grandTotal.totalSpent;
    grandTotal.utilizationPercentage = grandTotal.totalAllocated > 0
      ? Number(((grandTotal.totalSpent / grandTotal.totalAllocated) * 100).toFixed(2))
      : 0;

    // Monthly spend trend
    const monthlyTrend = await Expenditure.aggregate([
      { $match: { budgetId: { $in: budgetIds }, status: { $ne: 'Rejected' } } },
      { $group: { _id: { year: { $year: '$transactionDate' }, month: { $month: '$transactionDate' } }, totalSpent: { $sum: '$amountSpent' }, count: { $sum: 1 } } },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    res.json({
      success: true,
      data: {
        budgets,
        monthlyTrend,
        departmentSummaries,
        grandTotal,
        financialYears: financialYears.sort((a, b) => b.localeCompare(a)),
      },
    });
  } catch (err) { next(err); }
};

module.exports = { generateCSV, generatePDF, getDashboardReport };
