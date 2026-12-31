const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const {
  createInquiry,
  getInquiries,
  updateInquiryStatus
} = require('../controllers/inquiryController');

router.post('/', createInquiry);
router.get('/', authMiddleware, adminMiddleware, getInquiries);
router.patch('/:id', authMiddleware, adminMiddleware, updateInquiryStatus);

module.exports = router;
