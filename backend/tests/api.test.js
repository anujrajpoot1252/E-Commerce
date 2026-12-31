const mongoose = require("mongoose");
const request = require("supertest");
const connectDB = require("../config/db");
const { app } = require("../server");
const User = require("../models/User");
const Product = require("../models/Product");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const Inquiry = require("../models/Inquiry");

describe("ShopEase REST API", () => {
  let customerToken = "";
  let adminToken = "";
  let ownerToken = "";
  let createdProductId = "";
  let createdOrderId = "";
  let createdInquiryId = "";
  const tempEmail = `test_user_${Date.now()}@shopease.com`;

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    if (createdOrderId) {
      await Payment.deleteMany({ order: createdOrderId });
      await Order.findByIdAndDelete(createdOrderId);
    }
    if (createdInquiryId) {
      await Inquiry.findByIdAndDelete(createdInquiryId);
    }
    if (createdProductId) {
      await Product.findByIdAndDelete(createdProductId);
    }
    const tempUser = await User.findOne({ email: tempEmail });
    if (tempUser) {
      await Cart.deleteMany({ userId: tempUser._id });
      await User.findByIdAndDelete(tempUser._id);
    }
    await mongoose.connection.close();
  });

  test("GET / returns operational status", async () => {
    const res = await request(app).get("/");
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.endpoints).toHaveProperty("payments");
    expect(res.body.endpoints).toHaveProperty("owner");
  });

  test("Auth signup, login, and /api/auth/me work for customer, admin, and owner", async () => {
    const signup = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Jest Customer", email: tempEmail, password: "TestUser@123" });
    expect([200, 201]).toContain(signup.statusCode);

    const custLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: tempEmail, password: "TestUser@123" });
    expect(custLogin.statusCode).toBe(200);
    expect(custLogin.body.token).toBeTruthy();
    customerToken = custLogin.body.token;

    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${customerToken}`);
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.user.email).toBe(tempEmail);

    const adminLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@shopease.com", password: "Admin@123" });
    expect(adminLogin.statusCode).toBe(200);
    adminToken = adminLogin.body.token;

    const ownerLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "owner@shopease.com", password: "Owner@123" });
    expect(ownerLogin.statusCode).toBe(200);
    ownerToken = ownerLogin.body.token;
  });

  test("Products CRUD enforces admin/owner authorization", async () => {
    const listRes = await request(app).get("/api/products");
    expect(listRes.statusCode).toBe(200);
    expect(Array.isArray(listRes.body)).toBe(true);
    expect(listRes.body.length).toBeGreaterThanOrEqual(12);

    const forbiddenCreate = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        name: "Unauthorized Product",
        description: "Should fail",
        price: 100,
        category: "Electronics",
        stock: 2,
      });
    expect(forbiddenCreate.statusCode).toBe(403);

    const createRes = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Jest Test Earbuds",
        description: "Automated test product",
        price: 999,
        category: "Electronics",
        stock: 5,
        image: "images/products/headphones.jpg",
      });
    expect(createRes.statusCode).toBe(201);
    createdProductId = createRes.body.product._id;

    const updateRes = await request(app)
      .put(`/api/products/${createdProductId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Jest Test Earbuds Pro",
        description: "Updated test product",
        price: 1099,
        category: "Electronics",
        stock: 6,
        image: "images/products/headphones.jpg",
      });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.product.price).toBe(1099);
  });

  test("Cart, Sandbox Payment verification, and Order cancellation flow", async () => {
    const addCart = await request(app)
      .post("/api/cart/add")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ productId: createdProductId, quantity: 2 });
    expect(addCart.statusCode).toBe(200);

    const getCart = await request(app)
      .get("/api/cart")
      .set("Authorization", `Bearer ${customerToken}`);
    expect(getCart.statusCode).toBe(200);
    expect(getCart.body.totalPrice).toBe(2198);

    const initPay = await request(app)
      .post("/api/payments/create-order")
      .set("Authorization", `Bearer ${customerToken}`);
    expect(initPay.statusCode).toBe(200);
    expect(initPay.body.amount).toBe(219800);

    const badVerify = await request(app)
      .post("/api/payments/verify")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        razorpay_order_id: initPay.body.orderId,
        razorpay_payment_id: "pay_tampered",
        sandboxToken: "invalid_token",
        paymentMethod: "UPI",
        shippingAddress: { address: "12 MG Road", city: "Delhi", phone: "9876543210" },
      });
    expect(badVerify.statusCode).toBe(400);

    const goodVerify = await request(app)
      .post("/api/payments/verify")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        razorpay_order_id: initPay.body.orderId,
        razorpay_payment_id: `pay_jest_${Date.now()}`,
        sandboxToken: initPay.body.sandboxToken,
        paymentMethod: "UPI",
        shippingAddress: { address: "12 MG Road", city: "Delhi", phone: "9876543210" },
      });
    expect(goodVerify.statusCode).toBe(201);
    expect(goodVerify.body.payment.status).toBe("Success");
    createdOrderId = goodVerify.body.order._id;

    const myOrders = await request(app)
      .get("/api/orders/my-orders")
      .set("Authorization", `Bearer ${customerToken}`);
    expect(myOrders.statusCode).toBe(200);
    expect(myOrders.body.some((o) => o._id === createdOrderId)).toBe(true);

    const cancelOrder = await request(app)
      .put(`/api/orders/cancel/${createdOrderId}`)
      .set("Authorization", `Bearer ${customerToken}`);
    expect(cancelOrder.statusCode).toBe(200);
  });

  test("Admin and Owner role boundaries are enforced", async () => {
    const custAdminStats = await request(app)
      .get("/api/admin/stats")
      .set("Authorization", `Bearer ${customerToken}`);
    expect(custAdminStats.statusCode).toBe(403);

    const adminStats = await request(app)
      .get("/api/admin/stats")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(adminStats.statusCode).toBe(200);
    expect(adminStats.body.totalProducts).toBeGreaterThanOrEqual(12);

    const adminOnOwner = await request(app)
      .get("/api/owner/overview")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(adminOnOwner.statusCode).toBe(403);

    const ownerOverview = await request(app)
      .get("/api/owner/overview")
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(ownerOverview.statusCode).toBe(200);
    expect(ownerOverview.body.metrics.totalUsers).toBeGreaterThanOrEqual(3);

    const ownerUsers = await request(app)
      .get("/api/owner/users")
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(ownerUsers.statusCode).toBe(200);
    expect(Array.isArray(ownerUsers.body)).toBe(true);
  });

  test("B2B Inquiry submission and admin lead management work", async () => {
    const createInq = await request(app)
      .post("/api/inquiries")
      .send({
        productId: createdProductId,
        productName: "Jest Test Earbuds Pro",
        buyerName: "Rahul Traders",
        phone: "9876543210",
        city: "Jaipur",
        quantity: 25,
        message: "Need bulk wholesale quote",
      });
    expect(createInq.statusCode).toBe(201);
    expect(createInq.body.inquiry.status).toBe("New");
    createdInquiryId = createInq.body.inquiry._id;

    const listInq = await request(app)
      .get("/api/inquiries")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(listInq.statusCode).toBe(200);
    expect(listInq.body.some((i) => i._id === createdInquiryId)).toBe(true);

    const patchInq = await request(app)
      .patch(`/api/inquiries/${createdInquiryId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "Forwarded", notes: "Sent to supplier" });
    expect(patchInq.statusCode).toBe(200);
    expect(patchInq.body.inquiry.status).toBe("Forwarded");
  });
});
