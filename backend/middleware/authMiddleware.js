import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

// Protect routes
export const protect = async (req, res, next) => {
  let token;

  // Check for token in header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      // Get token from header (e.g., "Bearer <token>")
      token = req.headers.authorization.split(" ")[1];

      if (!token) {
        console.warn("🔐 Token missing from Bearer header");
        return res.status(401).json({ message: "Not authorized, malformed token" });
      }

      // Verify token
      if (!process.env.JWT_SECRET) {
        console.error("❌ JWT_SECRET not defined in .env file");
        return res.status(500).json({ message: "Server configuration error" });
      }

      console.log(`🔐 Verifying token for ${req.method} ${req.path}`);
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from the token payload (id)
      req.user = await User.findById(decoded.id).select("-password");

      if (!req.user) {
        console.warn(`🔐 User not found for token ID: ${decoded.id}`);
        return res.status(401).json({ message: "Not authorized, user not found" });
      }

      console.log(`✅ Authentication successful for user: ${req.user.name} (${req.user.email})`);
      next();
    } catch (error) {
      console.error("❌ Token verification failed:", error.message);

      // Provide specific error messages
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ message: "Not authorized, token expired" });
      } else if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({ message: "Not authorized, invalid token" });
      } else {
        return res.status(401).json({ message: "Not authorized, token failed" });
      }
    }
  } else {
    console.warn(`🔐 No authorization header for ${req.method} ${req.path}`);
    return res.status(401).json({ message: "Not authorized, no token" });
  }
};