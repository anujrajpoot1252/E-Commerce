const crypto = require("crypto");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Payment = require("../models/Payment");
const User = require("../models/User");
const { sendOrderConfirmation } = require("../utils/mailer");

const ONLINE_METHODS = new Set(["UPI", "Card"]);

function getRazorpayCredentials() {
  const keyId = (process.env.RAZORPAY_KEY_ID || "").trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  return keyId && keySecret ? { keyId, keySecret } : null;
}

function signSandboxOrder(orderId, userId) {
  const secret = process.env.JWT_SECRET || "shopease_sandbox_secret";
  return crypto.createHmac("sha256", secret).update(`${orderId}:${userId}`).digest("hex");
}

async function loadValidatedCart(userId) {
  const cart = await Cart.findOne({ userId }).populate("items.productId");
  if (!cart || !cart.items || cart.items.length === 0) {
    const err = new Error("Cart is empty");
    err.status = 400;
    throw err;
  }

  for (const item of cart.items) {
    if (!item.productId || item.productId.stock < item.quantity) {
      const name = item.productId ? item.productId.name : "Product";
      const err = new Error(`Not enough stock for: ${name}`);
      err.status = 400;
      throw err;
    }
  }

  return cart;
}

// POST /api/payments/create-order
const createPaymentOrder = async (req, res) => {
  try {
    const userId = req.user.id;
    const cart = await loadValidatedCart(userId);
    const amountRupees = Number(cart.totalPrice || 0);
    const amountPaise = Math.round(amountRupees * 100);

    if (amountPaise <= 0) {
      return res.status(400).json({ message: "Order total must be greater than zero" });
    }

    const creds = getRazorpayCredentials();
    if (creds) {
      const auth = Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: `rcpt_${String(userId).slice(-6)}_${Date.now()}`,
        }),
      });
      const rzpData = await rzpRes.json();
      if (!rzpRes.ok) {
        return res.status(502).json({
          message: rzpData.error?.description || "Failed to initialize Razorpay order",
        });
      }

      return res.json({
        mode: "razorpay",
        keyId: creds.keyId,
        orderId: rzpData.id,
        amount: rzpData.amount,
        amountRupees,
        currency: rzpData.currency || "INR",
      });
    }

    const orderId = `sandbox_order_${crypto.randomBytes(6).toString("hex")}`;
    const sandboxToken = signSandboxOrder(orderId, userId);

    return res.json({
      mode: "sandbox",
      orderId,
      sandboxToken,
      amount: amountPaise,
      amountRupees,
      currency: "INR",
    });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
};

// POST /api/payments/verify
const verifyPayment = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      sandboxToken,
      shippingAddress,
      paymentMethod = "UPI",
    } = req.body;

    if (!shippingAddress || !shippingAddress.address || !shippingAddress.city || !shippingAddress.phone) {
      return res.status(400).json({ message: "Complete shipping address is required" });
    }

    if (!ONLINE_METHODS.has(paymentMethod)) {
      return res.status(400).json({ message: "Invalid online payment method" });
    }

    if (!razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({ message: "Missing payment transaction details" });
    }

    const creds = getRazorpayCredentials();
    let gatewayMode = "sandbox";

    if (creds) {
      const expected = crypto
        .createHmac("sha256", creds.keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

      if (!razorpay_signature || expected !== razorpay_signature) {
        return res.status(400).json({ message: "Payment signature verification failed" });
      }
      gatewayMode = "razorpay";
    } else {
      const expectedSandbox = signSandboxOrder(razorpay_order_id, userId);
      if (!sandboxToken || sandboxToken !== expectedSandbox) {
        return res.status(400).json({ message: "Invalid sandbox payment token" });
      }
    }

    const cart = await loadValidatedCart(userId);
    const orderItems = cart.items.map((item) => ({
      productId: item.productId._id,
      name: item.productId.name,
      price: item.productId.price,
      quantity: item.quantity,
      size: item.size || "",
    }));

    const order = new Order({
      userId,
      items: orderItems,
      shippingAddress,
      totalAmount: cart.totalPrice,
      paymentMethod,
    });
    await order.save();

    for (const item of cart.items) {
      await Product.findByIdAndUpdate(item.productId._id, {
        $inc: { stock: -item.quantity },
      });
    }

    await Cart.findOneAndDelete({ userId });

    const payment = new Payment({
      order: order._id,
      user: userId,
      transactionId: razorpay_payment_id,
      paymentGateway: gatewayMode === "razorpay" ? "Razorpay" : "Manual",
      paymentMethod,
      amount: order.totalAmount,
      currency: "INR",
      status: "Success",
      paidAt: new Date(),
      gatewayResponse: {
        mode: gatewayMode,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
      },
    });
    await payment.save();

    const buyer = await User.findById(userId).select("name email").lean();
    sendOrderConfirmation(order, buyer, payment.transactionId).catch(() => {});

    res.status(201).json({
      message: "Payment verified and order placed",
      order,
      payment,
    });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
};
