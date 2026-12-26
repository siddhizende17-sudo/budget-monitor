const AuditLog = require('../models/AuditLog');

/**
 * Audit Logger — records all financial create/update/delete operations
 * Per architecture.md: every financial write must produce an audit log entry
 */
const logAudit = async ({
  action,
  entity,
  entityId,
  performedBy,
  departmentId,
  before,
  after,
  description,
  req,
}) => {
  try {
    await AuditLog.create({
      action,
      entity,
      entityId,
      performedBy: performedBy._id || performedBy,
      performedByName: performedBy.name,
      performedByRole: performedBy.role,
      departmentId,
      before,
      after,
      description,
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
    });
  } catch (err) {
    // Per rules.md: failed audit log runs are logged to console, never silently skipped
    console.error('[AUDIT LOG ERROR] Failed to write audit entry:', err.message, {
      action, entity, entityId, performedBy: performedBy?._id,
    });
  }
};

module.exports = { logAudit };
