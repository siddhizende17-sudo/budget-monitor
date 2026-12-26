const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');

// Placeholder user routes (profile update etc.)
router.get('/profile', authenticate, (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

module.exports = router;
