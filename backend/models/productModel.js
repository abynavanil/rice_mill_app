import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    pricePerKg: {
      type: Number,
      required: true,
    },
    timePerKgMinutes: {
      type: Number, // e.g., 5 means 5 minutes to process 1kg
      required: true,
    },
  },
  {
    timestamps: true, // to track created/updated times
  }
);

const Product = mongoose.model("Product", productSchema);

export default Product;
