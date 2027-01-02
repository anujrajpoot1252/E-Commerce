const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");

const ALLOWED_ORDER_STATUSES = [
  "Placed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Return Requested",
  "Replacement Requested",
  "Returned",
  "Replaced",
];

// GET /api/admin/stats
const getDashboardStats = async (req, res) => {
  try {
    const [totalProducts, totalOrders, totalCustomers, revenueAgg] =
      await Promise.all([
        Product.countDocuments(),
        Order.countDocuments(),
        User.countDocuments({ role: "customer" }),
        Order.aggregate([
          { $match: { status: { $ne: "Cancelled" } } },
          { $group: { _id: null, total: { $sum: "$totalAmount" } } },
        ]),
      ]);

    const totalRevenue = revenueAgg.length > 0 ? revenueAgg[0].total : 0;

    res.json({
      totalProducts,
      totalOrders,
      totalRevenue,
      totalCustomers,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/admin/orders
const getAllOrders = async (req, res) => {
  try {
    const status = (req.query.status || "").trim();
    const search = (req.query.search || "").trim().toLowerCase();

    const query = {};
    if (status && ALLOWED_ORDER_STATUSES.includes(status)) {
      query.status = status;
    }

    let orders = await Order.find(query)
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    if (search) {
      orders = orders.filter((order) => {
        const orderId = String(order._id || "").toLowerCase();
        const customerName = String(order.userId?.name || "").toLowerCase();
        const customerEmail = String(order.userId?.email || "").toLowerCase();
        return (
          orderId.includes(search) ||
          customerName.includes(search) ||
          customerEmail.includes(search)
        );
      });
    }

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/admin/orders/:id/status
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!ALLOWED_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Invalid status. Allowed values: ${ALLOWED_ORDER_STATUSES.join(", ")}`,
      });
    }

    const order = await Order.findById(req.params.id).populate(
      "userId",
      "name email"
    );
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const previousStatus = order.status;
    if (previousStatus === status) {
      return res.json({ message: "Order status unchanged", order });
    }

    // Restore stock when transitioning into Cancelled; verify & deduct if re-opening
    if (previousStatus !== "Cancelled" && status === "Cancelled") {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: item.quantity },
        });
      }
    } else if (previousStatus === "Cancelled" && status !== "Cancelled") {
      for (const item of order.items) {
        const product = await Product.findById(item.productId);
        if (!product || product.stock < item.quantity) {
          return res.status(400).json({
            message: `Insufficient stock to reactivate order for: ${item.name}`,
          });
        }
      }
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: -item.quantity },
        });
      }
    }

    order.status = status;
    await order.save();

    res.json({ message: `Order status updated to ${status}`, order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getAllOrders,
  updateOrderStatus,
};
