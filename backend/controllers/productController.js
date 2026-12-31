const Product = require('../models/Product');
const { isCloudinaryConfigured, uploadToCloudinary } = require('../utils/cloudinary');

async function resolveUploadedImage(req) {
  if (req.file) {
    if (isCloudinaryConfigured()) {
      return uploadToCloudinary(req.file.path);
    }
    return `/uploads/${req.file.filename}`;
  }
  return req.body.image ? String(req.body.image).trim() : '';
}

// 1. Get all products (with optional search, category, and sort)
const getProducts = async (req, res) => {
  try {
    const search = (req.query.search || '').trim();
    const category = (req.query.category || '').trim();
    const sortParam = req.query.sort || '';

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    if (category && category.toLowerCase() !== 'all') {
      query.category = { $regex: `^${category}$`, $options: 'i' };
    }

    let sortOption = { createdAt: -1 };
    if (sortParam === 'price_asc') sortOption = { price: 1 };
    else if (sortParam === 'price_desc') sortOption = { price: -1 };

    const products = await Product.find(query).sort(sortOption);
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 2. Get single product by ID
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const ALLOWED_MODES = new Set(['all', 'inquiry', 'affiliate', 'dropship']);

function parseB2BFields(body) {
  const moq = Math.max(1, Number(body.moq) || 1);
  const mode = ALLOWED_MODES.has(body.listingMode) ? body.listingMode : 'all';
  return {
    supplierName: body.supplierName ? String(body.supplierName).trim() : '',
    supplierUrl: body.supplierUrl ? String(body.supplierUrl).trim() : '',
    moq,
    commissionRate: body.commissionRate ? String(body.commissionRate).trim() : '',
    listingMode: mode
  };
}

// 3. Add new product
const addProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock } = req.body;
    const resolvedImage = await resolveUploadedImage(req);

    if (!name || !description || !category || price === undefined || Number(price) < 0) {
      return res.status(400).json({ message: 'Valid product name, description, category, and non-negative price are required' });
    }

    const parsedStock = stock === undefined ? 0 : Number(stock);
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ message: 'Stock must be a non-negative number' });
    }

    const newProduct = new Product({
      name: String(name).trim(),
      description: String(description).trim(),
      price: Number(price),
      category: String(category).trim(),
      stock: parsedStock,
      image: resolvedImage,
      ...parseB2BFields(req.body)
    });

    await newProduct.save();
    res.status(201).json({ message: 'Product added successfully', product: newProduct });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 4. Update product
const updateProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock } = req.body;
    const resolvedImage = await resolveUploadedImage(req);

    if (!name || !description || !category || price === undefined || Number(price) < 0) {
      return res.status(400).json({ message: 'Valid product name, description, category, and non-negative price are required' });
    }

    const parsedStock = stock === undefined ? 0 : Number(stock);
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ message: 'Stock must be a non-negative number' });
    }

    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      {
        name: String(name).trim(),
        description: String(description).trim(),
        price: Number(price),
        category: String(category).trim(),
        stock: parsedStock,
        image: resolvedImage,
        ...parseB2BFields(req.body)
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ message: 'Product updated successfully', product: updated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 5. Delete product
const deleteProduct = async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getProducts,
  getProductById,
  addProduct,
  updateProduct,
  deleteProduct
};
