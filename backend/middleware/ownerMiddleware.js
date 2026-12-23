/**
 * Ensures the authenticated user has store owner privileges.
 * Must be used after authMiddleware.
 */
const ownerMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== "owner") {
    return res.status(403).json({
      message: "Access denied. Owner privileges required.",
    });
  }
  next();
};

module.exports = ownerMiddleware;
