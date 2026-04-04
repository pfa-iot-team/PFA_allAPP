// src/middleware/authMiddleware.js
import jwt from 'jsonwebtoken';

/**
 * Authentication middleware
 * Verifies JWT token and attaches user info to req.user
 */
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Access denied. No token provided." });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // attach decoded user info (id, role, etc.) to request
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid token." });
  }
};

/**
 * Role-based authorization middleware
 * Usage: authorize(['ADMIN', 'TRANSPORTER'])
 */
export const authorize = (roles = []) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized. No user info." });
  }

  if (roles.length && !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Forbidden. You do not have access." });
  }

  next();
};
export const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: "No token provided" });

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // make user info available in controllers
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

export default authMiddleware;