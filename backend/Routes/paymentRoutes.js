import express from "express";
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  getPaymentStatus
} from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// All payment routes require authentication
router.post("/create-order", protect, createRazorpayOrder);
router.post("/verify", protect, verifyRazorpayPayment);
router.get("/status/:bookingId", protect, getPaymentStatus);

export default router;