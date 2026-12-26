const mongoose = require('mongoose');

/**
 * Budget Model — annual/quarterly budget allocations per department
 */
const budgetSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    financialYear: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}$/, 'Financial year must be in format YYYY-YY (e.g. 2024-25)'],
    },
    quarter: {
      type: String,
      enum: ['Q1', 'Q2', 'Q3', 'Q4', 'Annual'],
      default: 'Annual',
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
      index: true,
    },
    allocatedAmount: {
      type: Number,
      required: true,
      min: [0, 'Allocated amount cannot be negative'],
    },
    allocationDate: { type: Date, required: true },
    periodStartDate: { type: Date, required: true },
    periodEndDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['Active', 'Closed', 'Suspended'],
      default: 'Active',
    },
    description: { type: String, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Calculated fields — updated by monitoring engine
    totalSpent: { type: Number, default: 0 },
    utilizationPercentage: { type: Number, default: 0 },
    lastCalculatedAt: { type: Date },
  },
  { timestamps: true }
);

// Indexes for monitoring engine queries
budgetSchema.index({ departmentId: 1, financialYear: 1 });
budgetSchema.index({ financialYear: 1, status: 1 });
budgetSchema.index({ periodEndDate: 1 });

module.exports = mongoose.model('Budget', budgetSchema);
