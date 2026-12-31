const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    category: { type: String, required: true },
    stock: { type: Number, default: 0 },
    image: { type: String, default: '' },
    supplierName: { type: String, default: '' },
    supplierUrl: { type: String, default: '' },
    moq: { type: Number, default: 1, min: 1 },
    commissionRate: { type: String, default: '' },
    listingMode: {
      type: String,
      enum: ['all', 'inquiry', 'affiliate', 'dropship'],
      default: 'all'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
