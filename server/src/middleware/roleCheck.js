/**
 * Role-Based Access Control Middleware
 * Enforced server-side on EVERY financial-write endpoint per rules.md
 */

/**
 * requireRoles — allow only specified roles to proceed
 * @param {...string} roles - Allowed role names
 */
const requireRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required.', code: 'AUTH_REQUIRED' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required roles: ${roles.join(', ')}. Your role: ${req.user.role}`,
        code: 'RBAC_INSUFFICIENT_ROLE',
      });
    }
    next();
  };
};

/**
 * requireDepartmentAccess — ensure non-Admin users can only access their own department's data
 * Checks req.params.departmentId or req.body.departmentId against req.user.departmentId
 */
const requireDepartmentAccess = (req, res, next) => {
  if (req.user.role === 'Admin') return next(); // Admins have platform-wide access

  const targetDeptId = req.params.departmentId || req.body.departmentId || req.query.departmentId;
  if (!targetDeptId) return next(); // No dept filter → allow (will be scoped in controller)

  const userDeptId = req.user.departmentId?._id?.toString() || req.user.departmentId?.toString();
  if (targetDeptId !== userDeptId) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. You can only access your own department\'s data.',
      code: 'RBAC_DEPARTMENT_MISMATCH',
    });
  }
  next();
};

module.exports = { requireRoles, requireDepartmentAccess };
