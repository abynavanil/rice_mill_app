import express from "express";
import { registerUser, loginUser, getMyProfile, getAllProducts, getUserOrders, getUserNotifications, markNotificationRead, updateOrderPaymentMethod } from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/products", getAllProducts);

// Private routes (logged-in user)
router.get("/me", protect, getMyProfile);
router.get("/orders", protect, getUserOrders);
router.patch("/orders/:id/payment-method", protect, updateOrderPaymentMethod);
router.get("/notifications", protect, getUserNotifications);
router.patch("/notifications/:id/read", protect, markNotificationRead);

export default router;
