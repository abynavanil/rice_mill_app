import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import UserNavbar from "../components/UserNavbar";

export default function Queue() {
  const location = useLocation();
  const navigate = useNavigate();
  const [waitTime, setWaitTime] = useState(0);

  // booking info passed from Product page
  const booking = location.state?.booking;

  useEffect(() => {
    if (!booking) {
      navigate("/product"); // if no booking, redirect back
      return;
    }

    // Calculate initial wait time and set up an interval to update it
    const calculateWait = () => {
      if (booking.estimatedStartTime) {
        const now = new Date();
        const startTime = new Date(booking.estimatedStartTime);
        const diffMinutes = Math.max(0, Math.round((startTime - now) / (1000 * 60)));
        setWaitTime(diffMinutes);
      } else {
        setWaitTime(null); // No estimated time available yet
      }
    };

    calculateWait(); // initial calculation
    const intervalId = setInterval(calculateWait, 60000); // update every minute

    return () => clearInterval(intervalId); // cleanup on unmount
  }, [booking, navigate]);

  if (!booking) return null;

  // Helper to format date and time
  const formatDateTime = (isoString) => {
    if (!isoString) return "N/A";
    return new Date(isoString).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <UserNavbar />
      <div className="flex justify-center items-center min-h-screen bg-gray-100 p-4">
      {/* Ticket Container */}
      <div className="relative bg-white shadow-2xl w-full max-w-sm">
        {/* Top section with perforated edge */}
        <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-6 rounded-t-lg relative">
          <div className="text-center">
            <h1 className="text-2xl font-bold">RICE MILL</h1>
            <p className="text-green-100 text-sm">Booking Ticket</p>
          </div>

          {/* Perforated line */}
          <div className="absolute bottom-0 left-0 right-0 h-4 bg-white"
               style={{
                 clipPath: 'polygon(0 0, 5% 100%, 10% 0, 15% 100%, 20% 0, 25% 100%, 30% 0, 35% 100%, 40% 0, 45% 100%, 50% 0, 55% 100%, 60% 0, 65% 100%, 70% 0, 75% 100%, 80% 0, 85% 100%, 90% 0, 95% 100%, 100% 0, 100% 100%, 0 100%)'
               }}>
          </div>
        </div>

        {/* Main ticket content */}
        <div className="p-6 pt-8">
          {/* Booking ID */}
          <div className="text-center mb-6">
            <p className="text-gray-500 text-sm">Booking ID</p>
            <p className="text-xl font-mono font-bold text-gray-800">
              {booking._id ? booking._id.slice(-8).toUpperCase() : 'N/A'}
            </p>
          </div>

          {/* Status Badge */}
          <div className="text-center mb-6">
            <span className={`px-4 py-2 rounded-full text-sm font-semibold uppercase tracking-wide ${
              booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
              booking.status === 'processing' ? 'bg-blue-100 text-blue-800' :
              booking.status === 'completed' ? 'bg-green-100 text-green-800' :
              booking.status === 'delayed' ? 'bg-red-100 text-red-800' :
              booking.status === 'confirmed' ? 'bg-green-100 text-green-800' :
              'bg-gray-100 text-gray-800'
            }`}>
              {booking.status}
            </span>
            {booking.status === 'pending' && (
              <p className="text-sm text-yellow-700 mt-2">
                ⏳ Waiting for admin confirmation to get estimated timing
              </p>
            )}
          </div>

          {/* Payment Status */}
          {booking.paymentStatus && (
            <div className="text-center mb-6">
              <div className="text-sm text-gray-600 mb-1">Payment Status</div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                booking.paymentStatus === 'completed' ? 'bg-green-100 text-green-800' :
                booking.paymentStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {booking.paymentStatus === 'completed' ? '✅ Paid' :
                 booking.paymentStatus === 'pending' ? '⏳ Pending' : '❌ Failed'}
              </span>
            </div>
          )}

          {/* Product Details */}
          <div className="border-2 border-dashed border-gray-200 p-4 mb-6 rounded-lg">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Product:</span>
                <span className="font-semibold text-gray-800">
                  {booking.productType?.name || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Quantity:</span>
                <span className="font-semibold text-gray-800">{booking.quantityKg} kg</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Rate:</span>
                <span className="font-semibold text-gray-800">₹{booking.ratePerKg}/kg</span>
              </div>
              <div className="flex justify-between items-center border-t pt-3">
                <span className="text-gray-600 text-lg">Total Amount:</span>
                <span className="font-bold text-xl text-green-600">
                  ₹{booking.totalPrice}
                </span>
              </div>
            </div>
          </div>

          {/* Time Information */}
          <div className="bg-gray-50 p-4 rounded-lg mb-6">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Processing Time:</span>
                <span className="font-semibold">{booking.totalTimeMinutes} mins</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Wait Time:</span>
                <span className={`font-bold ${waitTime !== null ? 'text-orange-600' : 'text-gray-500'}`}>
                  {waitTime !== null ? `${waitTime} mins` : 'Awaiting confirmation'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Est. Start:</span>
                <span className="text-sm">
                  {booking.estimatedStartTime
                    ? formatDateTime(booking.estimatedStartTime)
                    : 'Will be set when confirmed'}
                </span>
              </div>
              {booking.estimatedDeliveryTime && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Est. Delivery:</span>
                  <span className="text-sm font-medium text-green-600">
                    {formatDateTime(booking.estimatedDeliveryTime)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="text-center text-xs text-gray-500 mb-4">
            <p>Please keep this ticket safe</p>
            <p>Show this at the mill when your turn arrives</p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2">
            <button
              onClick={() => navigate("/product")}
              className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition font-semibold"
            >
              Book Another Product
            </button>
            <button
              onClick={() => navigate("/tickets")}
              className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
            >
              View All My Tickets
            </button>
            <button
              onClick={() => window.print()}
              className="w-full bg-gray-600 text-white py-2 rounded-lg hover:bg-gray-700 transition"
            >
              Print This Ticket
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
