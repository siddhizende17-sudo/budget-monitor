const express = require('express');
const router = express.Router();
const { getUsers, createUser, updateUser, deleteUser, getDepartments, createDepartment, updateDepartment, getThresholds, updateThresholds, getAuditLogs, getPlatformStats, triggerAnomalySweep } = require('../controllers/admin.controller');
const { authenticate } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roleCheck');

router.use(authenticate, requireRoles('Admin'));

router.get('/stats', getPlatformStats);
router.get('/users', getUsers);
router.post('/users', createUser);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.get('/departments', authenticate, requireRoles('Admin', 'Finance Officer'), getDepartments);
router.post('/departments', createDepartment);
router.put('/departments/:id', updateDepartment);
router.get('/thresholds', getThresholds);
router.put('/thresholds', updateThresholds);
router.get('/audit-logs', getAuditLogs);
router.post('/sweep', triggerAnomalySweep);

module.exports = router;
