import User from "../models/userModel.js";
import Product from "../models/productModel.js";
import Booking from "../models/bookingModel.js";
import Notification from "../models/notificationModel.js";
import bcrypt from "bcryptjs";
import generateToken from "../utils/generateToken.js";

// @desc    Register a new user
// @route   POST /api/users/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    const { name, phone, email, password } = req.body;

    if (!name || !phone || !email || !password) {
      return res.status(400).json({ message: "Please fill all fields" });
    }

    const userExists = await User.findOne({ $or: [{ email }, { phone }] });
    if (userExists) {
      return res
        .status(400)
        .json({ message: "User with this email or phone already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      phone,
      email,
      password: hashedPassword,
      role: 'customer' // Security: Never allow role assignment from public registration
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/users/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const { email, phone, password } = req.body;
    const user = await User.findOne({ $or: [{ email }, { phone }] });

    // Explicitly block admins from using the general user login route.
    // This prevents confusion and ensures they use the correct /admin/login path.
    if (user && user.role === 'admin') {
      return res.status(403)
        .json({ message: "Please use the admin login page." });
    }

    if (user && (await bcrypt.compare(password, user.password))) {
      res.json({
        _id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: "Invalid phone or password" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get logged-in user profile
// @route   GET /api/users/me
// @access  Private
export const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      res.json({
        _id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
      });
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all products for users
// @route   GET /api/users/products
// @access  Public
export const getAllProducts = async (req, res) => {
  try {
    const products = await Product.find({}).select('-__v').sort({ name: 1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user's booking history
// @route   GET /api/users/orders
// @access  Private
export const getUserOrders = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('productType', 'name pricePerKg timePerKgMinutes')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user's notifications
// @route   GET /api/users/notifications
// @access  Private
export const getUserNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .populate('relatedBooking', 'status productType quantityKg')
      .sort({ createdAt: -1 });

    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark notification as read
// @route   PATCH /api/users/notifications/:id/read
// @access  Private
export const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    notification.isRead = true;
    await notification.save();

    res.json({ message: "Notification marked as read" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update order payment method
// @route   PATCH /api/users/orders/:id/payment-method
// @access  Private
export const updateOrderPaymentMethod = async (req, res) => {
  try {
    const { paymentMethod } = req.body;

    // Validate payment method
    if (!paymentMethod || !['cash_on_delivery', 'online'].includes(paymentMethod)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!booking) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Only allow changing payment method for pending/confirmed orders
    if (!['pending', 'confirmed'].includes(booking.status)) {
      return res.status(400).json({ message: "Cannot change payment method for this order status" });
    }

    booking.paymentMethod = paymentMethod;

    // If cash on delivery, mark payment as pending
    if (paymentMethod === 'cash_on_delivery') {
      booking.paymentStatus = 'pending';
    }

    await booking.save();

    res.json({
      message: "Payment method updated successfully",
      paymentMethod: booking.paymentMethod,
      paymentStatus: booking.paymentStatus
    });
  } catch (error) {
    console.error("❌ updateOrderPaymentMethod error:", error.message);
    res.status(500).json({ message: "Failed to update payment method" });
  }
};
