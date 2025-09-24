import express from "express";
const router = express.Router();

import { 
  createBooking, 
  getAllBookings, 
  getMyBookings, 
  getQueue 
} from "../controllers/bookingController.js";

import { protect } from "../middleware/authMiddleware.js"; // ensure user is logged in
import { admin } from "../middleware/adminMiddleware.js";    // optional admin check

// @route   POST /api/bookings
// @desc    Create a new booking
// @access  Protected (any logged-in user)
router.post("/", protect, createBooking);

// @route   GET /api/bookings
// @desc    Get all bookings (Admin only)
router.get("/", protect, admin, getAllBookings);

// @route   GET /api/bookings/me
// @desc    Get bookings of logged-in user
router.get("/me", protect, getMyBookings);

// @route   GET /api/bookings/queue
// @desc    Get live queue with estimated times
router.get("/queue", protect, getQueue);

export default router;
