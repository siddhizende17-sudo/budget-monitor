const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { getAllExpenditures, getExpenditureById, downloadExpenditureDocument, createExpenditure, updateExpenditure, deleteExpenditure, getCategoryBreakdown } = require('../controllers/expenditure.controller');
const { authenticate } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roleCheck');

// File upload configuration
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads'));
try { if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true }); } catch {}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s/g, '_')}`),
});
const fileFilter = (req, file, cb) => {
  const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Only PDF and image files are allowed.'), false);
};
const upload = multer({ storage, fileFilter, limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5242880 } });

router.use(authenticate);

router.get('/', getAllExpenditures);
router.get('/breakdown', getCategoryBreakdown);
router.get('/:id/document', downloadExpenditureDocument);
router.get('/:id', getExpenditureById);
router.post('/', requireRoles('Admin', 'Finance Officer', 'Department Head'), upload.single('supportingDocument'), createExpenditure);
router.put('/:id', requireRoles('Admin', 'Finance Officer', 'Department Head'), upload.single('supportingDocument'), updateExpenditure);
router.delete('/:id', requireRoles('Admin', 'Finance Officer'), deleteExpenditure);

module.exports = router;
