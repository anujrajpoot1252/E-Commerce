const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const ownerMiddleware = require("../middleware/ownerMiddleware");
const {
  getOwnerOverview,
  getUsers,
  updateUserRole,
} = require("../controllers/ownerController");

router.use(authMiddleware, ownerMiddleware);

router.get("/overview", getOwnerOverview);
router.get("/users", getUsers);
router.patch("/users/:id/role", updateUserRole);

module.exports = router;
