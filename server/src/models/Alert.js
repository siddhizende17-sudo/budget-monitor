const mongoose = require('mongoose');

/**
 * Alert Model — anomaly detection results
 * Types: Under-utilization | Overspending | Spending Spike
 * Severity: Low | Medium | High | Critical
 */
const alertSchema = new mongoose.Schema(
  {
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
      index: true,
    },
    budgetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Budget',
      required: true,
      index: true,
    },
    alertType: {
      type: String,
      enum: ['Under-utilization', 'Overspending', 'Spending Spike'],
      required: true,
    },
    severityLevel: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      required: true,
    },
    message: { type: String, required: true },
    details: {
      utilizationPercentage: Number,
      allocatedAmount: Number,
      totalSpent: Number,
      elapsedPeriodPercentage: Number,
      thresholdBreached: String,
      transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expenditure' },
    },
    status: {
      type: String,
      enum: ['Open', 'Acknowledged', 'Resolved'],
      default: 'Open',
    },
    acknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    acknowledgedAt: { type: Date },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
    resolutionNotes: { type: String },
  },
  { timestamps: true }
);

alertSchema.index({ departmentId: 1, status: 1 });
alertSchema.index({ alertType: 1, severityLevel: 1 });
alertSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);
