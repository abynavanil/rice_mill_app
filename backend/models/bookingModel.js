import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    productType: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    quantityKg: { type: Number, required: true },  // how much quantity
    ratePerKg: { type: Number, required: true }, // ₹ per kg
    timePerKg: { type: Number, required: true }, // minutes per kg
    totalTimeMinutes: { type: Number, required: true }, // calculated in controller
    totalPrice: { type: Number, required: true },       // calculated in controller
    estimatedStartTime: { type: Date },
    estimatedDeliveryTime: { type: Date }, 
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "cancelled", "delayed", "confirmed", "delivered"],
      default: "pending"
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "completed", "failed"],
      default: "pending"
    },
    paymentMethod: {
      type: String,
      enum: ["online", "cash_on_delivery"],
      default: "online"
    },
    paymentId: { type: String },
    razorpayOrderId: { type: String },
    paymentDate: { type: Date },
  },
  { timestamps: true }
);

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
