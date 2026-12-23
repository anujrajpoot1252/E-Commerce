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

// Admin product management routes
router.post('/', authMiddleware, adminMiddleware, uploadProductImage.single('imageFile'), addProduct);
router.put('/:id', authMiddleware, adminMiddleware, uploadProductImage.single('imageFile'), updateProduct);
router.delete('/:id', authMiddleware, adminMiddleware, deleteProduct);

module.exports = router;
