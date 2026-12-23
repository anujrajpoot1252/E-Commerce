/**
 * Ensures the authenticated user has administrator privileges.
 * Must be used after authMiddleware.
 */
const adminMiddleware = (req, res, next) => {
  if (!req.user || (req.user.role !== "admin" && req.user.role !== "owner")) {
    return res.status(403).json({
      message: "Access denied. Administrator privileges required.",
    });
  }
  next();
};

module.exports = adminMiddleware;
