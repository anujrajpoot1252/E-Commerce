const Inquiry = require('../models/Inquiry');
const Product = require('../models/Product');

const ALLOWED_STATUSES = ['New', 'Contacted', 'Forwarded', 'Closed'];

// POST /api/inquiries (Public)
const createInquiry = async (req, res) => {
  try {
    const {
      productId = null,
      productName,
      buyerName,
      phone,
      email = '',
      city,
      quantity = 1,
      message = ''
    } = req.body;

    if (!productName || !buyerName || !phone || !city) {
      return res.status(400).json({
        message: 'Product name, buyer name, phone, and city are required.'
      });
    }

    const parsedQty = Math.max(1, Number(quantity) || 1);
    let supplierName = '';
    let validProductId = null;

    if (productId && /^[0-9a-fA-F]{24}$/.test(String(productId))) {
      const product = await Product.findById(productId).select('name supplierName');
      if (product) {
        validProductId = product._id;
        supplierName = product.supplierName || '';
      }
    }

    const inquiry = new Inquiry({
      productId: validProductId,
      productName: String(productName).trim(),
      supplierName,
      buyerName: String(buyerName).trim(),
      phone: String(phone).trim(),
      email: String(email || '').trim(),
      city: String(city).trim(),
      quantity: parsedQty,
      message: String(message || '').trim()
    });

    await inquiry.save();
    res.status(201).json({
      message: 'Inquiry sent successfully. Our B2B team will connect you with the supplier.',
      inquiry
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/inquiries (Admin / Owner)
const getInquiries = async (req, res) => {
  try {
    const status = (req.query.status || '').trim();
    const query = {};
    if (status && ALLOWED_STATUSES.includes(status)) {
      query.status = status;
    }

    const inquiries = await Inquiry.find(query).sort({ createdAt: -1 });
    res.json(inquiries);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/inquiries/:id (Admin / Owner)
const updateInquiryStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;
    const update = {};

    if (status !== undefined) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({
          message: `Invalid status. Allowed: ${ALLOWED_STATUSES.join(', ')}`
        });
      }
      update.status = status;
    }

    if (notes !== undefined) {
      update.notes = String(notes).trim();
    }

    const updated = await Inquiry.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true
    });

    if (!updated) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    res.json({ message: 'Inquiry updated', inquiry: updated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createInquiry,
  getInquiries,
  updateInquiryStatus
};
