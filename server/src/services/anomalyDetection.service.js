const Budget = require('../models/Budget');
const Expenditure = require('../models/Expenditure');
const Alert = require('../models/Alert');
const ThresholdConfig = require('../models/ThresholdConfig');
const { logAudit } = require('../middleware/auditLogger');

/**
 * Anomaly Detection Service
 * Implements rule-based detection per architecture.md:
 *   1. Under-utilization: utilization% < threshold after % period elapsed
 *   2. Overspending: totalSpent > allocatedAmount * (threshold/100)
 *   3. Spending Spike: transaction > spikeMultiplier * rolling avg
 *
 * All thresholds are loaded from ThresholdConfig — NEVER hardcoded.
 */

/**
 * Get active threshold configuration
 */
const getThresholds = async () => {
  let config = await ThresholdConfig.findOne({ isActive: true, name: 'Default' });
  if (!config) {
    // Create default config if none exists
    config = await ThresholdConfig.create({
      name: 'Default',
      underUtilizationThreshold: 40,
      periodElapsedThreshold: 70,
      overspendingThreshold: 100,
      spikeMultiplier: 3,
      spikeLookbackDays: 30,
    });
  }
  return config;
};

/**
 * Calculate elapsed period percentage for a budget
 * @returns {number} percentage of period elapsed (0-100)
 */
const calculateElapsedPeriodPercentage = (periodStartDate, periodEndDate) => {
  const now = new Date();
  const start = new Date(periodStartDate);
  const end = new Date(periodEndDate);
  const total = end - start;
  if (total <= 0) return 100;
  const elapsed = Math.min(now - start, total);
  if (elapsed <= 0) return 0;
  return Math.min((elapsed / total) * 100, 100);
};

/**
 * Calculate total spent for a budget from Expenditure records
 */
const calculateTotalSpent = async (budgetId) => {
  const result = await Expenditure.aggregate([
    { $match: { budgetId: budgetId, status: { $ne: 'Rejected' } } },
    { $group: { _id: null, total: { $sum: '$amountSpent' } } },
  ]);
  return result.length > 0 ? result[0].total : 0;
};

/**
 * Update budget utilization percentage
 */
const updateBudgetUtilization = async (budget) => {
  const totalSpent = await calculateTotalSpent(budget._id);
  // Guard against division by zero per rules.md
  const utilizationPercentage =
    budget.allocatedAmount > 0
      ? Math.round((totalSpent / budget.allocatedAmount) * 10000) / 100
      : 0;

  await Budget.findByIdAndUpdate(budget._id, {
    totalSpent,
    utilizationPercentage,
    lastCalculatedAt: new Date(),
  });

  return { totalSpent, utilizationPercentage };
};

/**
 * Check under-utilization anomaly
 */
const checkUnderUtilization = async (budget, utilizationPercentage, thresholds) => {
  const elapsedPercentage = calculateElapsedPeriodPercentage(budget.periodStartDate, budget.periodEndDate);

  if (
    elapsedPercentage >= thresholds.periodElapsedThreshold &&
    utilizationPercentage < thresholds.underUtilizationThreshold
  ) {
    // Avoid duplicate open alerts
    const existing = await Alert.findOne({
      budgetId: budget._id,
      alertType: 'Under-utilization',
      status: 'Open',
    });
    if (existing) return null;

    const severity = utilizationPercentage < 20 ? 'Critical' : utilizationPercentage < 30 ? 'High' : 'Medium';

    return Alert.create({
      departmentId: budget.departmentId,
      budgetId: budget._id,
      alertType: 'Under-utilization',
      severityLevel: severity,
      message: `Budget "${budget.title}" is under-utilized: only ${utilizationPercentage.toFixed(1)}% spent with ${elapsedPercentage.toFixed(1)}% of the period elapsed (threshold: <${thresholds.underUtilizationThreshold}% after ${thresholds.periodElapsedThreshold}% elapsed).`,
      details: {
        utilizationPercentage,
        allocatedAmount: budget.allocatedAmount,
        totalSpent: budget.totalSpent,
        elapsedPeriodPercentage: elapsedPercentage,
        thresholdBreached: `Under-utilization: ${utilizationPercentage.toFixed(1)}% < ${thresholds.underUtilizationThreshold}%`,
      },
    });
  }
  return null;
};

/**
 * Check overspending anomaly
 */
const checkOverspending = async (budget, totalSpent, thresholds) => {
  const overspendLimit = budget.allocatedAmount * (thresholds.overspendingThreshold / 100);
  if (totalSpent > overspendLimit) {
    const existing = await Alert.findOne({
      budgetId: budget._id,
      alertType: 'Overspending',
      status: 'Open',
    });
    if (existing) return null;

    const overspendPercent = budget.allocatedAmount > 0
      ? (totalSpent / budget.allocatedAmount) * 100
      : 0;
    const severity = overspendPercent > 150 ? 'Critical' : overspendPercent > 120 ? 'High' : 'Medium';

    return Alert.create({
      departmentId: budget.departmentId,
      budgetId: budget._id,
      alertType: 'Overspending',
      severityLevel: severity,
      message: `Budget "${budget.title}" has been overspent: ₹${totalSpent.toLocaleString('en-IN')} spent vs ₹${budget.allocatedAmount.toLocaleString('en-IN')} allocated (${overspendPercent.toFixed(1)}%).`,
      details: {
        utilizationPercentage: overspendPercent,
        allocatedAmount: budget.allocatedAmount,
        totalSpent,
        thresholdBreached: `Overspending: ${overspendPercent.toFixed(1)}% > ${thresholds.overspendingThreshold}%`,
      },
    });
  }
  return null;
};

/**
 * Check spending spike anomaly for a specific transaction
 * @param {Object} expenditure - newly recorded expenditure
 */
const checkSpendingSpike = async (expenditure, thresholds) => {
  const lookbackDate = new Date();
  lookbackDate.setDate(lookbackDate.getDate() - thresholds.spikeLookbackDays);

  const result = await Expenditure.aggregate([
    {
      $match: {
        departmentId: expenditure.departmentId,
        transactionDate: { $gte: lookbackDate, $lt: expenditure.transactionDate },
        status: { $ne: 'Rejected' },
        _id: { $ne: expenditure._id },
      },
    },
    {
      $group: {
        _id: null,
        avgAmount: { $avg: '$amountSpent' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (!result.length || result[0].count < 5) return null; // Not enough history

  const avgAmount = result[0].avgAmount;
  if (avgAmount <= 0) return null;

  const spikeThreshold = avgAmount * thresholds.spikeMultiplier;
  if (expenditure.amountSpent > spikeThreshold) {
    const budget = await require('../models/Budget').findById(expenditure.budgetId);
    const spikeRatio = (expenditure.amountSpent / avgAmount).toFixed(1);
    const severity = spikeRatio > 10 ? 'Critical' : spikeRatio > 5 ? 'High' : 'Medium';

    return Alert.create({
      departmentId: expenditure.departmentId,
      budgetId: expenditure.budgetId,
      alertType: 'Spending Spike',
      severityLevel: severity,
      message: `Spending spike detected: ₹${expenditure.amountSpent.toLocaleString('en-IN')} transaction is ${spikeRatio}x the ${thresholds.spikeLookbackDays}-day rolling average of ₹${avgAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}.`,
      details: {
        allocatedAmount: budget?.allocatedAmount,
        totalSpent: expenditure.amountSpent,
        thresholdBreached: `Spike: ${spikeRatio}x average (threshold: ${thresholds.spikeMultiplier}x)`,
        transactionId: expenditure._id,
      },
    });
  }
  return null;
};

/**
 * Run all anomaly checks for a single budget (on-write trigger)
 */
const runAnomalyChecksForBudget = async (budget) => {
  try {
    const thresholds = await getThresholds();
    const { totalSpent, utilizationPercentage } = await updateBudgetUtilization(budget);

    const [underUtilAlert, overspendAlert] = await Promise.all([
      checkUnderUtilization({ ...budget.toObject(), totalSpent }, utilizationPercentage, thresholds),
      checkOverspending({ ...budget.toObject(), totalSpent }, totalSpent, thresholds),
    ]);

    const alerts = [underUtilAlert, overspendAlert].filter(Boolean);
    if (alerts.length > 0) {
      console.log(`[ANOMALY] ${alerts.length} alert(s) generated for budget ${budget._id}`);
    }
    return alerts;
  } catch (err) {
    // Per rules.md: failed detection is logged, never silently skipped
    console.error(`[ANOMALY DETECTION ERROR] Budget ${budget._id}:`, err.message);
    return [];
  }
};

/**
 * Run anomaly checks for a new expenditure (on-write trigger)
 */
const runAnomalyChecksForExpenditure = async (expenditure) => {
  try {
    const thresholds = await getThresholds();
    const budget = await require('../models/Budget').findById(expenditure.budgetId);
    if (!budget) return [];

    const alerts = await Promise.all([
      runAnomalyChecksForBudget(budget),
      checkSpendingSpike(expenditure, thresholds),
    ]);

    return alerts.flat().filter(Boolean);
  } catch (err) {
    console.error(`[ANOMALY DETECTION ERROR] Expenditure ${expenditure._id}:`, err.message);
    return [];
  }
};

/**
 * Run full platform anomaly sweep (called by cron job)
 */
const runFullAnomalySweep = async () => {
  console.log('[CRON] Starting full anomaly detection sweep...');
  try {
    const activeBudgets = await Budget.find({ status: 'Active' });
    let totalAlerts = 0;

    for (const budget of activeBudgets) {
      const alerts = await runAnomalyChecksForBudget(budget);
      totalAlerts += alerts.length;
    }

    console.log(`[CRON] Anomaly sweep complete. ${activeBudgets.length} budgets checked, ${totalAlerts} alerts generated.`);
  } catch (err) {
    console.error('[CRON] Anomaly sweep failed:', err.message);
  }
};

module.exports = {
  getThresholds,
  calculateElapsedPeriodPercentage,
  calculateTotalSpent,
  updateBudgetUtilization,
  runAnomalyChecksForBudget,
  runAnomalyChecksForExpenditure,
  runFullAnomalySweep,
};
