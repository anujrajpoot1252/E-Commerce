const Product = require('../models/Product');
const { isCloudinaryConfigured, uploadToCloudinary } = require('../utils/cloudinary');

async function saveFileToStorage(file) {
  if (isCloudinaryConfigured()) {
    return uploadToCloudinary(file.path);
  }
  return `/uploads/${file.filename}`;
}

function parseImageList(rawImages, fallbackImage) {
  let list = [];
  if (Array.isArray(rawImages)) {
    list = rawImages;
  } else if (typeof rawImages === 'string' && rawImages.trim()) {
    try {
      const parsed = JSON.parse(rawImages);
      list = Array.isArray(parsed) ? parsed : rawImages.split(',');
    } catch {
      list = rawImages.split(',');
    }
  }
  const cleaned = list.map((item) => String(item || '').trim()).filter(Boolean);
  const primary = fallbackImage ? String(fallbackImage).trim() : '';
  if (primary && !cleaned.includes(primary)) {
    cleaned.unshift(primary);
  }
  return cleaned;
}

async function resolveUploadedImages(req) {
  const files = [];
  if (req.file) files.push(req.file);
  if (req.files) {
    if (Array.isArray(req.files.imageFile)) files.push(...req.files.imageFile);
    if (Array.isArray(req.files.imageFiles)) files.push(...req.files.imageFiles);
  }

  const uploadedUrls = [];
  for (const file of files) {
    uploadedUrls.push(await saveFileToStorage(file));
  }

  const existingUrls = parseImageList(req.body.images, req.body.image);
  const combined = [...new Set([...uploadedUrls, ...existingUrls])].slice(0, 6);
  return {
    image: combined[0] || '',
    images: combined
  };
}

function parseSizes(rawSizes) {
  let list = [];
  if (Array.isArray(rawSizes)) {
    list = rawSizes;
  } else if (typeof rawSizes === 'string' && rawSizes.trim()) {
    try {
      const parsed = JSON.parse(rawSizes);
      list = Array.isArray(parsed) ? parsed : rawSizes.split(',');
    } catch {
      list = rawSizes.split(',');
    }
  }
  return [...new Set(list.map((s) => String(s || '').trim()).filter(Boolean))].slice(0, 12);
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

// 3. Add new product
const addProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock } = req.body;
    const { image: resolvedImage, images: resolvedImages } = await resolveUploadedImages(req);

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
      images: resolvedImages,
      sizes: parseSizes(req.body.sizes)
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
    const { image: resolvedImage, images: resolvedImages } = await resolveUploadedImages(req);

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
        images: resolvedImages,
        sizes: parseSizes(req.body.sizes)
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
