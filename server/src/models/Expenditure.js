const mongoose = require('mongoose');

/**
 * Expenditure Model — individual spending transactions recorded against a budget
 */
const expenditureSchema = new mongoose.Schema(
  {
    budgetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Budget',
      required: true,
      index: true,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
      index: true,
    },
    transactionDate: { type: Date, required: true, index: true },
    amountSpent: {
      type: Number,
      required: true,
      min: [0.01, 'Amount spent must be greater than 0'],
    },
    expenseCategory: {
      type: String,
      required: true,
      enum: [
        'Personnel',
        'Operations',
        'Capital Expenditure',
        'Research & Development',
        'Infrastructure',
        'IT & Technology',
        'Training & Development',
        'Travel & Logistics',
        'Procurement',
        'Grants & Subsidies',
        'Miscellaneous',
      ],
    },
    description: { type: String, required: true, trim: true },
    vendorName: { type: String, trim: true },
    invoiceNumber: { type: String, trim: true },
    supportingDocumentRef: { type: String }, // file path or S3 URL
    supportingDocumentName: { type: String },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Approved',
    },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

// Indexes for monitoring engine and report queries
expenditureSchema.index({ budgetId: 1, transactionDate: -1 });
expenditureSchema.index({ departmentId: 1, transactionDate: -1 });
expenditureSchema.index({ expenseCategory: 1 });

module.exports = mongoose.model('Expenditure', expenditureSchema);
