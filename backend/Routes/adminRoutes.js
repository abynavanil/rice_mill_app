import express from "express";
import {
  getAllUsers,
  loginAdmin,
  updateUser,
  deleteUser,
  startPowerCut,
  endPowerCut,
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getDashboardStats,
  getAllBookings,
  updateBookingStatus,
  deleteBookingById,
  clearAllBookings,
  resetQueueTiming,
  confirmBooking,
  getBookingDebugInfo,
  forceCleanupBookings,
  testEmail,
  markAsDelivered,
} from "../controllers/adminController.js";
import { protect } from "../middleware/authMiddleware.js";
import { admin } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Public route
router.post("/login", loginAdmin);

// Dashboard
router.get("/stats", protect, admin, getDashboardStats);

// User management
router.get("/users", protect, admin, getAllUsers);          // GET all users
router.patch("/users/:id", protect, admin, updateUser);     // UPDATE user
router.delete("/users/:id", protect, admin, deleteUser);    // DELETE user

// Power cut management
router.post("/powercut/start", protect, admin, startPowerCut); // Start power cut
router.post("/powercut/end", protect, admin, endPowerCut);     // End power cut

// Product management
router.get("/products", protect, admin, getAllProducts);        // GET all products
router.post("/products", protect, admin, createProduct);        // CREATE product
router.put("/products/:id", protect, admin, updateProduct);     // UPDATE product
router.delete("/products/:id", protect, admin, deleteProduct);  // DELETE product

// Booking management
router.get("/bookings", protect, admin, getAllBookings);
router.get("/bookings/debug", protect, admin, getBookingDebugInfo);
router.delete("/bookings/force-cleanup", protect, admin, forceCleanupBookings);
router.patch("/bookings/:id/status", protect, admin, updateBookingStatus);
router.delete("/bookings/:id", protect, admin, deleteBookingById);
router.delete("/bookings/clear-all", protect, admin, clearAllBookings);
router.post("/bookings/reset-queue", protect, admin, resetQueueTiming);
router.post("/bookings/:id/confirm", protect, admin, confirmBooking);
router.post("/bookings/:id/deliver", protect, admin, markAsDelivered);

// Test functionality
router.post("/test-email", protect, admin, testEmail);

export default router;
