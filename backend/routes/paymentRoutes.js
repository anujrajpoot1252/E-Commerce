const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
  createPaymentOrder,
  verifyPayment,
} = require("../controllers/paymentController");

router.use(authMiddleware);

router.post("/create-order", createPaymentOrder);
router.post("/verify", verifyPayment);

module.exports = router;
