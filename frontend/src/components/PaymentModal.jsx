import { useState } from "react";
import api from "../api/axios";

export default function PaymentModal({ isOpen, onClose, bookingData, onPaymentSuccess }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

  const handlePayment = async () => {
    setIsProcessing(true);
    setError("");

    try {
      // Create Razorpay order
      const orderResponse = await api.post("/payment/create-order", {
        amount: bookingData.totalPrice,
        bookingId: bookingData._id,
      });

      const { orderId, amount, currency, key } = orderResponse.data;

      // Razorpay checkout options
      const options = {
        key,
        amount,
        currency,
        name: "Rice Mill Services",
        description: `Payment for ${bookingData.productType?.name} processing`,
        order_id: orderId,
        handler: async function (response) {
          try {
            // Verify payment
            const verifyResponse = await api.post("/payment/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              bookingId: bookingData._id,
            });

            onPaymentSuccess(verifyResponse.data);
            onClose();
          } catch (error) {
            setError("Payment verification failed. Please contact support.");
            console.error("Payment verification error:", error);
          }
        },
        prefill: {
          name: localStorage.getItem("userName") || "",
          email: localStorage.getItem("userEmail") || "",
          contact: localStorage.getItem("userPhone") || "",
        },
        theme: {
          color: "#059669", // Green color to match the app theme
        },
        modal: {
          ondismiss: function () {
            setIsProcessing(false);
          },
        },
      };

      // Create Razorpay instance and open checkout
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to initiate payment");
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Complete Payment</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
              disabled={isProcessing}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          {/* Booking Summary */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h4 className="font-medium text-gray-900 mb-3">Booking Summary</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Product:</span>
                <span className="font-medium">{bookingData.productType?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Quantity:</span>
                <span className="font-medium">{bookingData.quantityKg} kg</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Rate:</span>
                <span className="font-medium">₹{bookingData.ratePerKg}/kg</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Processing Time:</span>
                <span className="font-medium">{bookingData.totalTimeMinutes} minutes</span>
              </div>
              <div className="border-t pt-2 mt-2">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-900">Total Amount:</span>
                  <span className="font-bold text-lg text-green-600">₹{bookingData.totalPrice}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Method Info */}
          <div className="mb-6">
            <div className="flex items-center space-x-2 mb-2">
              <img
                src="https://razorpay.com/assets/razorpay-logo.svg"
                alt="Razorpay"
                className="h-6"
              />
              <span className="text-sm text-gray-600">Secure payment powered by Razorpay</span>
            </div>
            <p className="text-xs text-gray-500">
              We accept UPI, Credit/Debit Cards, Net Banking, and Wallets
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              disabled={isProcessing}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handlePayment}
              disabled={isProcessing}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? "Processing..." : `Pay ₹${bookingData.totalPrice}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}