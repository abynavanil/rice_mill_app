import User from "../models/userModel.js";
import bcrypt from "bcryptjs";
import Booking from "../models/bookingModel.js";
import { sendNotification, sendPowerCutNotification, sendPowerRestoredNotification } from "../utils/notify.js";
import PowerCut from "../models/powercutModel.js";
import Product from "../models/productModel.js";
import Notification from "../models/notificationModel.js";
import generateToken from "../utils/generateToken.js";

// ================= ADMIN USER MANAGEMENT ==================

// @desc    Admin login
// @route   POST /api/admin/auth/login
// @access  Public
export const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log(`[Admin Login] Attempt for email: ${email}`);

    // find only admins
    const user = await User.findOne({ email, role: "admin" });

    if (!user) {
      console.log(`[Admin Login] Failure: No admin user found with email: ${email}`);
      return res.status(401).json({ message: "Invalid admin credentials" });
    }

    console.log(`[Admin Login] Success: Found admin user '${user.name}'`);
    const isMatch = await bcrypt.compare(password, user.password);

    if (isMatch) {
      console.log(`[Admin Login] Success: Password matches for user: ${email}`);
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      console.log(`[Admin Login] Failure: Password does not match for user: ${email}`);
      res.status(401).json({ message: "Invalid admin credentials" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// @desc    Get all users
// @route   GET /api/admin/users
// @access  Admin
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password"); // exclude password
    res.json(users);
  } catch (error) {
    console.error("❌ getAllUsers error:", error.message);
    res.status(500).json({ message: "Failed to fetch users" });
  }
};

// @desc    Update user by admin
// @route   PATCH /api/admin/users/:id
// @access  Admin
export const updateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.name = req.body.name || user.name;
    user.phone = req.body.phone || user.phone;
    user.email = req.body.email || user.email;

    // If password provided, hash before saving
    if (req.body.password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(req.body.password, salt);
    }

    if (req.body.role && ['admin', 'customer'].includes(req.body.role)) {
      user.role = req.body.role;
    }

    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      phone: updatedUser.phone,
      email: updatedUser.email,
      role: updatedUser.role,
    });
  } catch (error) {
    console.error("❌ updateUser error:", error.message);
    res.status(500).json({ message: "Failed to update user" });
  }
};

// @desc    Delete user by admin
// @route   DELETE /api/admin/users/:id
// @access  Admin
export const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    await user.deleteOne();
    res.json({ message: "User removed" });
  } catch (error) {
    console.error("❌ deleteUser error:", error.message);
    res.status(500).json({ message: "Failed to delete user" });
  }
};

// ================= DASHBOARD STATS ==================

// @desc    Get dashboard statistics
// @route   GET /api/admin/stats
// @access  Admin
export const getDashboardStats = async (req, res) => {
  try {
    const userCount = await User.countDocuments({ role: "customer" });
    const productCount = await Product.countDocuments();

    // Get detailed booking counts by status
    const pendingBookings = await Booking.countDocuments({
      status: { $in: ["pending", "processing", "delayed"] },
    });

    const confirmedBookings = await Booking.countDocuments({
      status: "confirmed"
    });

    const completedBookings = await Booking.countDocuments({
      status: "completed"
    });

    const totalBookings = await Booking.countDocuments();

    const activePowerCut = await PowerCut.findOne({ endTime: null });

    res.json({
      users: {
        total: userCount,
      },
      products: {
        total: productCount,
      },
      bookings: {
        pending: pendingBookings,
        confirmed: confirmedBookings,
        completed: completedBookings,
        total: totalBookings,
        active: pendingBookings + confirmedBookings // pending + confirmed = active bookings
      },
      powerCut: activePowerCut
        ? { startTime: activePowerCut.startTime, message: activePowerCut.message }
        : null,
    });
  } catch (error) {
    console.error("❌ getDashboardStats error:", error.message);
    res.status(500).json({ message: "Failed to fetch dashboard stats" });
  }
};

// ================= POWER CUT MANAGEMENT ==================

// @desc    Start a power cut (notify users with active bookings)
// @route   POST /api/admin/powercut/start
// @access  Admin
export const startPowerCut = async (req, res) => {
  try {
    const message = req.body.message || "⚠️ Power cut at the mill. Please wait for updates.";

    // Create a power cut record
    const powerCut = await PowerCut.create({ message });

    // Find all users with pending, processing, or confirmed bookings
    const affectedBookings = await Booking.find({
      status: { $in: ["pending", "processing", "confirmed"] },
    }).populate("user", "phone email");

    // Notify each user
    console.log(`🔔 Notifying ${affectedBookings.length} users about power cut`);
    for (let booking of affectedBookings) {
      if (booking.user && booking.user.email) {
        console.log(`📧 Notifying user: ${booking.user.name} (${booking.user.email})`);
        try {
          await sendPowerCutNotification(booking.user, message);
          powerCut.notifiedUsers.push(booking.user._id);
          console.log(`✅ Successfully notified ${booking.user.email}`);
        } catch (notifyError) {
          console.error(`❌ Failed to notify ${booking.user.email}:`, notifyError.message);
        }
      } else {
        console.warn(`⚠️ Skipping user without email: ${booking.user?.name || 'Unknown'}`);
      }
    }

    await powerCut.save();

    res.status(200).json({
      message: "Power cut notifications sent",
      powerCut,
    });
  } catch (error) {
    console.error("❌ startPowerCut error:", error.message);
    res.status(500).json({ message: "Failed to send power cut notifications" });
  }
};

// @desc    End the current power cut (notify all affected users)
// @route   POST /api/admin/powercut/end
// @access  Admin
export const endPowerCut = async (req, res) => {
  try {
    // Find the latest active power cut
    const powerCut = await PowerCut.findOne({ endTime: null })
      .sort({ startTime: -1 })
      .populate("notifiedUsers", "phone email");

    if (!powerCut) return res.status(404).json({ message: "No active power cut found" });

    powerCut.endTime = new Date();
    await powerCut.save();

    // Notify all previously affected users
    console.log(`🔔 Notifying ${powerCut.notifiedUsers.length} users about power restoration`);
    for (let user of powerCut.notifiedUsers) {
      if (user && user.email) {
        console.log(`📧 Notifying user about power restoration: ${user.name} (${user.email})`);
        try {
          await sendPowerRestoredNotification(user, "✅ Power restored at the mill. Thank you for waiting!");
          console.log(`✅ Successfully notified ${user.email} about power restoration`);
        } catch (notifyError) {
          console.error(`❌ Failed to notify ${user.email} about power restoration:`, notifyError.message);
        }
      } else {
        console.warn(`⚠️ Skipping user without email for power restoration notification`);
      }
    }

    res.status(200).json({
      message: "Power restored notifications sent",
      powerCut,
    });
  } catch (error) {
    console.error("❌ endPowerCut error:", error.message);
    res.status(500).json({ message: "Failed to notify users about power restoration" });
  }
};

// ================= PRODUCT MANAGEMENT ==================

// @desc    Get all products
// @route   GET /api/admin/products
// @access  Admin
export const getAllProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ name: 1 });
    res.json(products);
  } catch (error) {
    console.error("❌ getAllProducts error:", error.message);
    res.status(500).json({ message: "Failed to fetch products" });
  }
};

// @desc    Create new product
// @route   POST /api/admin/products
// @access  Admin
export const createProduct = async (req, res) => {
  try {
    const { name, pricePerKg, timePerKgMinutes } = req.body;

    // Check if product already exists
    const productExists = await Product.findOne({ name });
    if (productExists) {
      return res.status(400).json({ message: "Product already exists" });
    }

    const product = await Product.create({
      name,
      pricePerKg,
      timePerKgMinutes
    });

    res.status(201).json(product);
  } catch (error) {
    console.error("❌ createProduct error:", error.message);
    res.status(500).json({ message: "Failed to create product" });
  }
};

// @desc    Update product
// @route   PUT /api/admin/products/:id
// @access  Admin
export const updateProduct = async (req, res) => {
  try {
    const { name, pricePerKg, timePerKgMinutes } = req.body;
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Check if name is being changed and if it already exists
    if (name && name !== product.name) {
      const nameExists = await Product.findOne({ name });
      if (nameExists) {
        return res.status(400).json({ message: "Product name already exists" });
      }
    }

    product.name = name || product.name;
    product.pricePerKg = pricePerKg || product.pricePerKg;
    product.timePerKgMinutes = timePerKgMinutes || product.timePerKgMinutes;

    const updatedProduct = await product.save();
    res.json(updatedProduct);
  } catch (error) {
    console.error("❌ updateProduct error:", error.message);
    res.status(500).json({ message: "Failed to update product" });
  }
};

// @desc    Delete product
// @route   DELETE /api/admin/products/:id
// @access  Admin
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Check if product is referenced in any bookings
    const hasBookings = await Booking.findOne({ product: req.params.id });
    if (hasBookings) {
      return res.status(400).json({ 
        message: "Cannot delete product that has associated bookings" 
      });
    }

    await product.deleteOne();
    res.json({ message: "Product removed successfully" });
  } catch (error) {
    console.error("❌ deleteProduct error:", error.message);
    res.status(500).json({ message: "Failed to delete product" });
  }
};

// ================= BOOKING MANAGEMENT ==================

// @desc    Get all bookings
// @route   GET /api/admin/bookings
// @access  Admin
export const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({})
      .populate("user", "name email phone")
      .populate("productType", "name")
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    console.error("❌ getAllBookings error:", error.message);
    res.status(500).json({ message: "Failed to fetch bookings" });
  }
};

// @desc    Update booking status
// @route   PATCH /api/admin/bookings/:id/status
// @access  Admin
export const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["pending", "processing", "completed", "cancelled", "delayed"];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid or missing status" });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    booking.status = status;
    await booking.save();
    res.json(booking);
  } catch (error) {
    console.error("❌ updateBookingStatus error:", error.message);
    res.status(500).json({ message: "Failed to update booking status" });
  }
};

// @desc    Delete a booking
// @route   DELETE /api/admin/bookings/:id
// @access  Admin
export const deleteBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    await booking.deleteOne();
    res.json({ message: "Booking removed successfully" });
  } catch (error) {
    console.error("❌ deleteBookingById error:", error.message);
    res.status(500).json({ message: "Failed to delete booking" });
  }
};

// @desc    Clear all bookings
// @route   DELETE /api/admin/bookings/clear-all
// @access  Admin
export const clearAllBookings = async (req, res) => {
  try {
    // Get detailed breakdown before deletion for better feedback
    const totalBookings = await Booking.countDocuments();

    if (totalBookings === 0) {
      return res.json({
        message: "No bookings found to clear",
        deletedCount: 0,
        totalBookings: 0,
        statusBreakdown: {}
      });
    }

    // Get breakdown by status before deletion
    const statusBreakdown = await Booking.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    const statusCounts = {};
    statusBreakdown.forEach(item => {
      statusCounts[item._id] = item.count;
    });

    console.log(`🔍 Before deletion - Total bookings: ${totalBookings}`);
    console.log(`📊 Status breakdown:`, statusCounts);

    // Delete all bookings
    const result = await Booking.deleteMany({});

    // Verify deletion was successful
    const remainingBookings = await Booking.countDocuments();

    console.log(`✅ Admin cleared ${result.deletedCount} bookings - Queue reset`);
    console.log(`🔍 After deletion - Remaining bookings: ${remainingBookings}`);

    if (remainingBookings > 0) {
      console.warn(`⚠️ Warning: ${remainingBookings} bookings still remain after deletion`);
    }

    res.json({
      message: `Successfully cleared ${result.deletedCount} bookings. Queue timing has been reset.`,
      deletedCount: result.deletedCount,
      totalBookings: totalBookings,
      remainingBookings: remainingBookings,
      statusBreakdown: statusCounts,
      queueReset: true,
      success: remainingBookings === 0
    });
  } catch (error) {
    console.error("❌ clearAllBookings error:", error.message);
    res.status(500).json({
      message: "Failed to clear all bookings",
      error: error.message
    });
  }
};

// @desc    Force cleanup corrupted bookings
// @route   DELETE /api/admin/bookings/force-cleanup
// @access  Admin
export const forceCleanupBookings = async (req, res) => {
  try {
    console.log("🧹 Starting force cleanup of corrupted bookings...");

    // Get all bookings without population to avoid casting errors
    const allBookings = await Booking.find({}).lean();
    console.log(`📊 Found ${allBookings.length} total bookings`);

    let corruptedCount = 0;
    const corruptedIds = [];

    // Identify corrupted bookings
    for (const booking of allBookings) {
      let isCorrupted = false;

      // Check if productType is a string instead of ObjectId
      if (typeof booking.productType === 'string') {
        console.log(`❌ Corrupted booking found: ${booking._id} - productType is string: "${booking.productType}"`);
        isCorrupted = true;
      }

      // Check if user field is missing or invalid
      if (!booking.user) {
        console.log(`❌ Corrupted booking found: ${booking._id} - missing user field`);
        isCorrupted = true;
      }

      if (isCorrupted) {
        corruptedCount++;
        corruptedIds.push(booking._id);
      }
    }

    console.log(`🔍 Found ${corruptedCount} corrupted bookings out of ${allBookings.length} total`);

    // Delete all bookings using direct MongoDB operation to bypass validation
    const deleteResult = await Booking.collection.deleteMany({});

    console.log(`✅ Force cleanup completed: ${deleteResult.deletedCount} bookings removed`);

    // Verify cleanup
    const remainingCount = await Booking.countDocuments();

    res.json({
      message: "Force cleanup completed successfully",
      totalBookingsFound: allBookings.length,
      corruptedBookingsIdentified: corruptedCount,
      deletedCount: deleteResult.deletedCount,
      remainingCount: remainingCount,
      success: remainingCount === 0,
      corruptedIds: corruptedIds.map(id => id.toString())
    });

  } catch (error) {
    console.error("❌ forceCleanupBookings error:", error.message);
    res.status(500).json({
      message: "Failed to force cleanup bookings",
      error: error.message
    });
  }
};

// @desc    Test email functionality
// @route   POST /api/admin/test-email
// @access  Admin
export const testEmail = async (req, res) => {
  try {
    const { email, message } = req.body;
    const testEmail = email || "abhinavaa814@gmail.com"; // Default test email
    const testMessage = message || "🧪 This is a test email from Rice Mill System. If you receive this, email notifications are working correctly!";

    console.log(`📧 Testing email to: ${testEmail}`);

    await sendNotification({ email: testEmail, name: "Test User" }, testMessage, "🧪 Test Email - Rice Mill");

    res.json({
      message: "Test email sent successfully",
      sentTo: testEmail,
      testMessage: testMessage
    });
  } catch (error) {
    console.error("❌ Test email failed:", error.message);
    res.status(500).json({
      message: "Failed to send test email",
      error: error.message
    });
  }
};

// @desc    Get booking breakdown by status (for debugging)
// @route   GET /api/admin/bookings/debug
// @access  Admin
export const getBookingDebugInfo = async (req, res) => {
  try {
    // Get total count
    const totalBookings = await Booking.countDocuments();

    // Get breakdown by status
    const statusBreakdown = await Booking.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          bookings: {
            $push: {
              id: "$_id",
              user: "$user",
              productType: "$productType",
              quantityKg: "$quantityKg",
              totalPrice: "$totalPrice",
              createdAt: "$createdAt",
              updatedAt: "$updatedAt"
            }
          }
        }
      },
      {
        $sort: { "_id": 1 }
      }
    ]);

    // Get breakdown by payment status
    const paymentBreakdown = await Booking.aggregate([
      {
        $group: {
          _id: "$paymentStatus",
          count: { $sum: 1 }
        }
      }
    ]);

    // Recent bookings (last 10)
    const recentBookings = await Booking.find({})
      .populate("user", "name email")
      .populate("productType", "name")
      .sort({ createdAt: -1 })
      .limit(10);

    console.log(`🔍 Debug Info - Total bookings: ${totalBookings}`);
    console.log(`📊 Status breakdown:`, statusBreakdown.map(s => ({ status: s._id, count: s.count })));

    res.json({
      totalBookings,
      statusBreakdown: statusBreakdown.map(item => ({
        status: item._id,
        count: item.count,
        bookings: item.bookings
      })),
      paymentBreakdown: paymentBreakdown.map(item => ({
        paymentStatus: item._id,
        count: item.count
      })),
      recentBookings,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("❌ getBookingDebugInfo error:", error.message);
    res.status(500).json({
      message: "Failed to fetch booking debug info",
      error: error.message
    });
  }
};

// @desc    Reset queue timing (for testing)
// @route   POST /api/admin/bookings/reset-queue
// @access  Admin
export const resetQueueTiming = async (req, res) => {
  try {
    const now = new Date();

    // Reset timing for confirmed bookings only (these are the ones in the active queue)
    const confirmedBookings = await Booking.find({
      status: "confirmed"
    }).sort({ createdAt: 1 }); // Sort by creation order to maintain queue fairness

    let cumulativeTime = 0; // Start from zero as requested
    const updates = [];

    for (const booking of confirmedBookings) {
      // Reset queue from zero - each booking starts after the previous one finishes
      const estimatedStartTime = new Date(now.getTime() + cumulativeTime * 60 * 1000);
      const estimatedDeliveryTime = new Date(estimatedStartTime.getTime() + booking.totalTimeMinutes * 60 * 1000);

      updates.push({
        updateOne: {
          filter: { _id: booking._id },
          update: {
            estimatedStartTime: estimatedStartTime,
            estimatedDeliveryTime: estimatedDeliveryTime
          }
        }
      });

      cumulativeTime += booking.totalTimeMinutes;
    }

    // Clear estimated times for pending bookings (they'll get times when confirmed)
    await Booking.updateMany(
      { status: "pending" },
      {
        $unset: {
          estimatedStartTime: "",
          estimatedDeliveryTime: ""
        }
      }
    );

    if (updates.length > 0) {
      await Booking.bulkWrite(updates);
    }

    console.log(`✅ Queue timing reset from zero for ${updates.length} confirmed bookings`);

    res.json({
      message: `Queue timing reset successfully from zero. ${updates.length} confirmed bookings updated.`,
      updatedBookings: updates.length,
      totalQueueTime: cumulativeTime,
      note: "Pending bookings will get estimated times when confirmed by admin."
    });
  } catch (error) {
    console.error("❌ resetQueueTiming error:", error.message);
    res.status(500).json({
      message: "Failed to reset queue timing",
      error: error.message
    });
  }
};

// @desc    Mark booking as delivered and send notification
// @route   POST /api/admin/bookings/:id/deliver
// @access  Admin
export const markAsDelivered = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('user', 'email phone name').populate('productType', 'name');
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (booking.status !== 'confirmed') {
      return res.status(400).json({ message: "Only confirmed bookings can be marked as delivered" });
    }

    // Update booking status to delivered
    booking.status = 'delivered';
    await booking.save();

    // Send delivery notification to user
    if (booking.user && booking.user.email) {
      const message = `Dear ${booking.user.name}, your order for ${booking.productType.name} (${booking.quantityKg}kg) has been delivered successfully!

Booking ID: ${booking._id.toString().slice(-8).toUpperCase()}
Total amount: ₹${booking.totalPrice}

Thank you for choosing our rice mill services!`;

      try {
        await sendNotification(booking.user, message, "📦 Order Delivered - Rice Mill");

        // Create in-app notification
        await Notification.create({
          user: booking.user._id,
          title: "Order Delivered",
          message: message,
          type: 'order_delivered',
          relatedBooking: booking._id
        });

        console.log(`✅ Delivery notification sent to ${booking.user.email}`);
      } catch (notifyError) {
        console.error("Failed to send delivery notification:", notifyError);
      }
    }

    res.json({
      message: "Booking marked as delivered and user notified",
      booking
    });
  } catch (error) {
    console.error("❌ markAsDelivered error:", error.message);
    res.status(500).json({ message: "Failed to mark booking as delivered" });
  }
};

// @desc    Confirm booking and send notification
// @route   POST /api/admin/bookings/:id/confirm
// @access  Admin
export const confirmBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('user', 'email phone name').populate('productType', 'name');
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Calculate estimated times when admin confirms the booking
    const now = new Date();

    // Find all confirmed bookings that are still processing to calculate queue time
    const confirmedBookings = await Booking.find({
      status: 'confirmed',
      estimatedDeliveryTime: { $gt: now } // Only bookings that haven't finished yet
    }).sort({ estimatedStartTime: 1 });

    // Calculate cumulative time from existing confirmed bookings
    let cumulativeTime = 0;
    for (const confirmedBooking of confirmedBookings) {
      // If booking is already started, use remaining time
      if (confirmedBooking.estimatedStartTime <= now) {
        const remainingTime = Math.max(0, Math.round((confirmedBooking.estimatedDeliveryTime - now) / (1000 * 60)));
        cumulativeTime += remainingTime;
      } else {
        // If booking hasn't started yet, use full time
        cumulativeTime += confirmedBooking.totalTimeMinutes;
      }
    }

    // Set estimated times for this booking
    booking.estimatedStartTime = new Date(now.getTime() + cumulativeTime * 60 * 1000);
    booking.estimatedDeliveryTime = new Date(booking.estimatedStartTime.getTime() + booking.totalTimeMinutes * 60 * 1000);
    booking.status = 'confirmed';

    await booking.save();

    // Send confirmation notification to user
    if (booking.user && booking.user.email) {
      const message = `Dear ${booking.user.name}, your booking for ${booking.productType.name} (${booking.quantityKg}kg) has been confirmed. Booking ID: ${booking._id.toString().slice(-8).toUpperCase()}. Total amount: ₹${booking.totalPrice}`;

      try {
        await sendNotification(booking.user.email, booking.user.phone, "Booking Confirmed", message);

        // Create in-app notification
        await Notification.create({
          user: booking.user._id,
          title: "Booking Confirmed",
          message: message,
          type: 'booking_confirmation',
          relatedBooking: booking._id
        });
      } catch (notifyError) {
        console.error("Failed to send confirmation notification:", notifyError);
      }
    }

    res.json({
      message: "Booking confirmed and user notified",
      booking
    });
  } catch (error) {
    console.error("❌ confirmBooking error:", error.message);
    res.status(500).json({ message: "Failed to confirm booking" });
  }
};
