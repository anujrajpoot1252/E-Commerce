const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null
    },
    productName: { type: String, required: true, trim: true },
    supplierName: { type: String, default: '', trim: true },
    buyerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: '', trim: true },
    city: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    message: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'Forwarded', 'Closed'],
      default: 'New'
    },
    notes: { type: String, default: '', trim: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Inquiry', inquirySchema);
