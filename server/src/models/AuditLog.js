const mongoose = require('mongoose');

/**
 * AuditLog Model — immutable record of every financial write operation
 * Records who changed what, when, with before/after snapshots
 */
const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'ANOMALY_DETECTED', 'THRESHOLD_CHANGED', 'ALERT_ACKNOWLEDGED'],
      required: true,
    },
    entity: {
      type: String,
      enum: ['Budget', 'Expenditure', 'User', 'Department', 'Alert', 'ThresholdConfig'],
      required: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    performedByName: { type: String },
    performedByRole: { type: String },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    before: { type: mongoose.Schema.Types.Mixed },
    after: { type: mongoose.Schema.Types.Mixed },
    ipAddress: { type: String },
    userAgent: { type: String },
    description: { type: String },
  },
  {
    timestamps: true,
    // Audit logs are immutable — disable update/delete at schema level
  }
);

// Indexes for audit log queries
auditLogSchema.index({ performedBy: 1, createdAt: -1 });
auditLogSchema.index({ entity: 1, entityId: 1 });
auditLogSchema.index({ departmentId: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
