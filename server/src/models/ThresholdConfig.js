const mongoose = require('mongoose');

/**
 * ThresholdConfig Model — admin-configurable anomaly detection thresholds
 * CRITICAL: thresholds must NEVER be hardcoded per architecture.md
 */
const thresholdConfigSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    description: { type: String },
    // Under-utilization rule: flag budget if utilization% < underUtilizationThreshold
    // when elapsedPeriod% >= periodElapsedThreshold
    underUtilizationThreshold: {
      type: Number,
      default: 40,
      min: 0,
      max: 100,
      description: 'Flag as under-utilized if utilization% falls below this value',
    },
    periodElapsedThreshold: {
      type: Number,
      default: 70,
      min: 0,
      max: 100,
      description: 'Under-utilization rule activates after this % of the budget period has elapsed',
    },
    // Overspending rule: flag when totalSpent > allocatedAmount * (overspendingThreshold/100)
    overspendingThreshold: {
      type: Number,
      default: 100,
      min: 1,
      max: 200,
      description: 'Percent of allocated amount at which overspending is flagged',
    },
    // Spending spike rule: flag a transaction if it exceeds spikeMultiplier * rolling avg
    spikeMultiplier: {
      type: Number,
      default: 3,
      min: 1,
      description: 'A transaction is a spending spike if it exceeds this multiple of the dept rolling average',
    },
    spikeLookbackDays: {
      type: Number,
      default: 30,
      min: 7,
      description: 'Number of days to look back when calculating average spend for spike detection',
    },
    isActive: { type: Boolean, default: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ThresholdConfig', thresholdConfigSchema);
