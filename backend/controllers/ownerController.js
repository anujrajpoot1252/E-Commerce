const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");

const MANAGEABLE_ROLES = ["customer", "admin"];

// GET /api/owner/overview
const getOwnerOverview = async (req, res) => {
  try {
    const [products, orders, users] = await Promise.all([
      Product.find().lean(),
      Order.find().populate("userId", "name email").sort({ createdAt: -1 }).lean(),
      User.find().select("-password").lean(),
    ]);

    const activeOrders = orders.filter((o) => o.status !== "Cancelled");
    const deliveredOrders = orders.filter((o) => o.status === "Delivered");
    const cancelledOrders = orders.filter((o) => o.status === "Cancelled");

    const grossRevenue = activeOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const deliveredRevenue = deliveredOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const averageOrderValue = activeOrders.length > 0 ? Math.round(grossRevenue / activeOrders.length) : 0;
    const fulfilmentRate = orders.length > 0 ? Math.round((deliveredOrders.length / orders.length) * 100) : 0;

    const statusCounts = { Placed: 0, Processing: 0, Shipped: 0, Delivered: 0, Cancelled: 0 };
    for (const o of orders) {
      if (Object.prototype.hasOwnProperty.call(statusCounts, o.status)) {
        statusCounts[o.status] += 1;
      }
    }

    const categoryMap = new Map();
    for (const p of products) {
      const cat = p.category || "Uncategorized";
      const entry = categoryMap.get(cat) || { category: cat, productCount: 0, totalStock: 0, inventoryValue: 0, lowStockCount: 0 };
      entry.productCount += 1;
      entry.totalStock += Number(p.stock || 0);
      entry.inventoryValue += Number(p.price || 0) * Number(p.stock || 0);
      if (Number(p.stock || 0) <= 5) entry.lowStockCount += 1;
      categoryMap.set(cat, entry);
    }

    const roleCounts = { owner: 0, admin: 0, customer: 0 };
    for (const u of users) {
      const role = u.role || "customer";
      roleCounts[role] = (roleCounts[role] || 0) + 1;
    }

    res.json({
      metrics: {
        grossRevenue,
        deliveredRevenue,
        averageOrderValue,
        fulfilmentRate,
        totalOrders: orders.length,
        cancelledOrders: cancelledOrders.length,
        totalProducts: products.length,
        totalUsers: users.length,
      },
      roleCounts,
      statusCounts,
      categories: Array.from(categoryMap.values()).sort((a, b) => b.inventoryValue - a.inventoryValue),
      topOrders: activeOrders.slice(0, 5),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/owner/users
const getUsers = async (req, res) => {
  try {
    const roleFilter = (req.query.role || "").trim().toLowerCase();
    const search = (req.query.search || "").trim().toLowerCase();

    const query = {};
    if (roleFilter && ["owner", "admin", "customer"].includes(roleFilter)) {
      query.role = roleFilter;
    }

    let users = await User.find(query).select("-password").sort({ createdAt: -1 }).lean();
    if (search) {
      users = users.filter(
        (u) =>
          String(u.name || "").toLowerCase().includes(search) ||
          String(u.email || "").toLowerCase().includes(search)
      );
    }

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/owner/users/:id/role
const updateUserRole = async (req, res) => {
  try {
    const nextRole = String(req.body.role || "").trim().toLowerCase();
    if (!MANAGEABLE_ROLES.includes(nextRole)) {
      return res.status(400).json({
        message: `Invalid role. Allowed values: ${MANAGEABLE_ROLES.join(", ")}`,
      });
    }

    if (String(req.params.id) === String(req.user.id)) {
      return res.status(400).json({ message: "Cannot change your own owner role." });
    }

    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "owner") {
      return res.status(400).json({ message: "Cannot modify another owner account." });
    }

    user.role = nextRole;
    await user.save();

    res.json({ message: `User role updated to ${nextRole}`, user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getOwnerOverview,
  getUsers,
  updateUserRole,
};
