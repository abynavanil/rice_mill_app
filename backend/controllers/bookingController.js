import Booking from "../models/bookingModel.js";
import PowerCut from "../models/powercutModel.js";
import Product from "../models/productModel.js";

// @desc    Create new booking
// @route   POST /api/bookings
// @access  Protected (user must be logged in)
export const createBooking = async (req, res) => {
  try {
    const { productId, quantityKg } = req.body;
    const userId = req.user._id; // from protect middleware

    if (!productId || !quantityKg || quantityKg <= 0) {
      return res.status(400).json({ message: "Valid Product ID and quantity are required." });
    }

    // ✅ Step 1: Fetch product details from DB to ensure data integrity.
    // This prevents users from manipulating price or time on the client-side.
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    // ✅ Step 2: Check if there's an active powercut (one without an end time)
    const activePowerCut = await PowerCut.findOne({ endTime: null });

    // Use product data from the database for calculations
    const totalTimeMinutes = quantityKg * product.timePerKgMinutes;

    // ✅ Step 6: Calculate total price using the price from the database
    const totalPrice = quantityKg * product.pricePerKg;

    // ✅ Step 3: Create and save the new booking (no estimated times yet)
    const booking = new Booking({
      user: userId,
      productType: product._id, // Store a reference to the product
      quantityKg,
      ratePerKg: product.pricePerKg, // Store the price at time of booking
      timePerKg: product.timePerKgMinutes, // Store the time factor at time of booking
      totalPrice,
      totalTimeMinutes,
      // estimatedStartTime and estimatedDeliveryTime will be set when admin confirms
      status: activePowerCut ? "delayed" : "pending",
    });

    const savedBooking = await booking.save();

    res.status(201).json({
      message: activePowerCut
        ? "Booking created, but delayed due to powercut"
        : "Booking created successfully",
      booking: await savedBooking.populate('productType', 'name'), // Send back populated booking
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all bookings (Admin only)
// @route   GET /api/bookings/all
// @access  Protected (admin)
export const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({})
      .populate("user", "name phone")
      .populate("productType", "name");
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get bookings of logged-in user
// @route   GET /api/bookings/mybookings
// @access  Protected (user)
export const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate("productType", "name")
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get live queue with estimated times
// @route   GET /api/bookings/queue
// @access  Protected (user/admin)
export const getQueue = async (req, res) => {
  try {
    // Find all active bookings, sorted by estimatedStartTime
    const queue = await Booking.find({ status: { $in: ["pending", "delayed", "processing"] } })
      .sort({ estimatedStartTime: 1 })
      .populate("user", "name phone")
      .populate("productType", "name");

    const now = new Date();
    const formattedQueue = queue.map((booking) => {
      const waitMinutes = Math.max(
        0,
        Math.round((booking.estimatedStartTime - now) / (60 * 1000))
      );
      return {
        bookingId: booking._id,
        user: booking.user,
        productType: booking.productType?.name || "Unknown Product",
        quantityKg: booking.quantityKg,
        estimatedStartTime: booking.estimatedStartTime,
        estimatedDeliveryTime: booking.estimatedDeliveryTime,
        waitTimeMinutes: waitMinutes,
        totalPrice: booking.totalPrice,
        status: booking.status,
      };
    });

    res.status(200).json({ queue: formattedQueue });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching queue" });
  }
};
