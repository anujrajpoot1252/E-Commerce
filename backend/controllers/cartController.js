const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Helper function to calculate total
const calculateTotal = (items) => {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
};

// 1. Get user cart
const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user.id }).populate('items.productId');
    if (!cart) {
      return res.json({ items: [], totalPrice: 0 });
    }
    res.json(cart);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 2. Add product to cart
const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1, size = '' } = req.body;
    const userId = req.user.id;

    const requestedQty = Number(quantity);
    if (!Number.isFinite(requestedQty) || requestedQty < 1) {
      return res.status(400).json({ message: 'Quantity must be at least 1' });
    }

    // Check product & stock
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const chosenSize = String(size || '').trim() || (Array.isArray(product.sizes) && product.sizes[0] ? product.sizes[0] : '');

    let cart = await Cart.findOne({ userId });

    if (!cart) {
      if (product.stock < requestedQty) {
        return res.status(400).json({ message: 'Not enough stock available' });
      }
      // Create new cart
      cart = new Cart({
        userId,
        items: [{ productId, quantity: requestedQty, price: product.price, size: chosenSize }],
        totalPrice: product.price * requestedQty
      });
    } else {
      // Check if product with same size already exists in cart
      const itemIndex = cart.items.findIndex(
        (item) => item.productId.toString() === productId && String(item.size || '') === chosenSize
      );
      const nextQty = itemIndex > -1 ? cart.items[itemIndex].quantity + requestedQty : requestedQty;

      if (product.stock < nextQty) {
        return res.status(400).json({ message: 'Not enough stock available' });
      }

      if (itemIndex > -1) {
        cart.items[itemIndex].quantity = nextQty;
        cart.items[itemIndex].price = product.price;
      } else {
        cart.items.push({ productId, quantity: requestedQty, price: product.price, size: chosenSize });
      }

      cart.totalPrice = calculateTotal(cart.items);
    }

    await cart.save();
    res.json({ message: 'Item added to cart', cart });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 2b. Update item quantity in cart
const updateCartItem = async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    const nextQty = Number(quantity);
    const cart = await Cart.findOne({ userId: req.user.id });

    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    const itemIndex = cart.items.findIndex((item) => item.productId.toString() === productId);
    if (itemIndex === -1) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }

    if (!Number.isFinite(nextQty) || nextQty <= 0) {
      cart.items.splice(itemIndex, 1);
    } else {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
      if (product.stock < nextQty) {
        return res.status(400).json({ message: `Only ${product.stock} units available in stock` });
      }
      cart.items[itemIndex].quantity = nextQty;
      cart.items[itemIndex].price = product.price;
    }

    cart.totalPrice = calculateTotal(cart.items);
    await cart.save();
    res.json({ message: 'Cart updated', cart });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 3. Remove single item from cart
const removeFromCart = async (req, res) => {
  try {
    const { productId } = req.params;
    const cart = await Cart.findOne({ userId: req.user.id });

    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    cart.items = cart.items.filter((item) => item.productId.toString() !== productId);
    cart.totalPrice = calculateTotal(cart.items);

    await cart.save();
    res.json({ message: 'Item removed from cart', cart });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 4. Clear full cart
const clearCart = async (req, res) => {
  try {
    await Cart.findOneAndDelete({ userId: req.user.id });
    res.json({ message: 'Cart cleared successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart
};
