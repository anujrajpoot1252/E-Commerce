const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const uploadProductImage = require('../middleware/uploadMiddleware');
const {
  getProducts,
  getProductById,
  addProduct,
  updateProduct,
  deleteProduct
} = require('../controllers/productController');

// Public product routes
router.get('/', getProducts);
router.get('/:id', getProductById);

const productUploadFields = uploadProductImage.fields([
  { name: 'imageFile', maxCount: 1 },
  { name: 'imageFiles', maxCount: 5 }
]);

// Admin product management routes
router.post('/', authMiddleware, adminMiddleware, productUploadFields, addProduct);
router.put('/:id', authMiddleware, adminMiddleware, productUploadFields, updateProduct);
router.delete('/:id', authMiddleware, adminMiddleware, deleteProduct);

module.exports = router;
