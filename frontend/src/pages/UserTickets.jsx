import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../api/axios";
import UserNavbar from "../components/UserNavbar";
import PaymentModal from "../components/PaymentModal";

export default function UserTickets() {
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedTicketForPayment, setSelectedTicketForPayment] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [newBookingId, setNewBookingId] = useState(null);
  const [lastFetchTime, setLastFetchTime] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Check if we were redirected here from a new booking
    if (location.state?.newBooking) {
      setSuccessMessage(location.state.message || "✅ Booking created successfully!");
      setNewBookingId(location.state.newBooking._id);

      // Store in localStorage for persistence across refreshes
      localStorage.setItem('newBookingSuccess', JSON.stringify({
        message: location.state.message || "✅ Booking created successfully!",
        bookingId: location.state.newBooking._id,
        timestamp: Date.now()
      }));

      // Clear the state to prevent showing the message on refresh
      navigate(location.pathname, { replace: true });

      // Clear the success message after 5 seconds
      setTimeout(() => {
        setSuccessMessage("");
        setNewBookingId(null);
        localStorage.removeItem('newBookingSuccess');
      }, 5000);
    } else {
      // Check if we have a stored success message (from refresh)
      const storedSuccess = localStorage.getItem('newBookingSuccess');
      if (storedSuccess) {
        try {
          const successData = JSON.parse(storedSuccess);
          // Show message only if it's less than 5 seconds old
          if (Date.now() - successData.timestamp < 5000) {
            setSuccessMessage(successData.message);
            setNewBookingId(successData.bookingId);

            // Clear after remaining time
            const remainingTime = 5000 - (Date.now() - successData.timestamp);
            setTimeout(() => {
              setSuccessMessage("");
              setNewBookingId(null);
              localStorage.removeItem('newBookingSuccess');
            }, remainingTime);
          } else {
            localStorage.removeItem('newBookingSuccess');
          }
        } catch (e) {
          localStorage.removeItem('newBookingSuccess');
        }
      }
    }

    const fetchTickets = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          navigate("/");
          return;
        }

        setIsLoading(true);
        const response = await api.get("/users/orders");
        setTickets(response.data);
        setLastFetchTime(Date.now());

        // Store tickets in localStorage as backup for refresh scenarios
        localStorage.setItem('userTickets', JSON.stringify({
          data: response.data,
          timestamp: Date.now()
        }));
      } catch (err) {
        setError(err.response?.data?.message || "Failed to fetch tickets");
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem('userTickets');
          navigate("/");
        } else {
          // On error, try to load from localStorage as fallback
          const cachedTickets = localStorage.getItem('userTickets');
          if (cachedTickets) {
            try {
              const ticketData = JSON.parse(cachedTickets);
              // Use cached data if it's less than 5 minutes old
              if (Date.now() - ticketData.timestamp < 300000) {
                setTickets(ticketData.data);
                setError("Using cached data. " + (err.response?.data?.message || "Failed to fetch latest tickets"));
              }
            } catch (e) {
              localStorage.removeItem('userTickets');
            }
          }
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchTickets();
  }, [navigate, location]);

  const formatDateTime = (isoString) => {
    if (!isoString) return "N/A";
    return new Date(isoString).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
        return 'bg-green-100 text-green-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'delivered':
        return 'bg-blue-100 text-blue-800';
      case 'delayed':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const printTicket = (ticket) => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Rice Mill Ticket - ${ticket._id.slice(-8).toUpperCase()}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              margin: 0;
              padding: 20px;
              background-color: #f5f5f5;
            }
            .ticket {
              background: white;
              max-width: 400px;
              margin: 0 auto;
              box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
              border-radius: 8px;
              overflow: hidden;
            }
            .ticket-header {
              background: linear-gradient(to right, #059669, #10b981);
              color: white;
              padding: 20px;
              text-align: center;
              position: relative;
            }
            .ticket-header h1 {
              margin: 0;
              font-size: 24px;
            }
            .ticket-header p {
              margin: 5px 0 0 0;
              opacity: 0.9;
            }
            .ticket-body {
              padding: 20px;
            }
            .booking-id {
              text-align: center;
              margin-bottom: 20px;
            }
            .booking-id p {
              margin: 0;
              color: #666;
              font-size: 12px;
            }
            .booking-id h2 {
              margin: 5px 0;
              font-family: monospace;
              font-size: 20px;
              color: #333;
            }
            .status-badge {
              display: inline-block;
              padding: 8px 16px;
              border-radius: 20px;
              font-size: 12px;
              font-weight: bold;
              text-transform: uppercase;
              margin-bottom: 20px;
            }
            .details-box {
              border: 2px dashed #ddd;
              padding: 15px;
              border-radius: 8px;
              margin-bottom: 20px;
            }
            .detail-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 8px;
            }
            .detail-row:last-child {
              margin-bottom: 0;
              padding-top: 8px;
              border-top: 1px solid #eee;
              font-weight: bold;
            }
            .footer {
              text-align: center;
              font-size: 10px;
              color: #666;
              margin-top: 20px;
            }
            @media print {
              body { background: white; }
              .ticket { box-shadow: none; }
            }
          </style>
        </head>
        <body>
          <div class="ticket">
            <div class="ticket-header">
              <h1>RICE MILL</h1>
              <p>Booking Ticket</p>
            </div>
            <div class="ticket-body">
              <div class="booking-id">
                <p>Booking ID</p>
                <h2>${ticket._id.slice(-8).toUpperCase()}</h2>
              </div>

              <div style="text-align: center; margin-bottom: 20px;">
                <span class="status-badge" style="background-color: ${ticket.status === 'pending' ? '#fef3c7; color: #92400e' : ticket.status === 'confirmed' ? '#d1fae5; color: #065f46' : ticket.status === 'processing' ? '#dbeafe; color: #1e40af' : ticket.status === 'completed' ? '#d1fae5; color: #065f46' : ticket.status === 'delivered' ? '#dbeafe; color: #1e40af' : ticket.status === 'delayed' ? '#fee2e2; color: #991b1b' : '#f3f4f6; color: #374151'}">
                  ${ticket.status}
                </span>
              </div>

              ${ticket.paymentStatus ? `
                <div style="text-align: center; margin-bottom: 20px;">
                  <p style="font-size: 12px; color: #666; margin: 0;">Payment Status</p>
                  <span style="display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 10px; font-weight: bold; background-color: ${ticket.paymentStatus === 'completed' ? '#d1fae5; color: #065f46' : ticket.paymentStatus === 'pending' ? '#fef3c7; color: #92400e' : '#fee2e2; color: #991b1b'}">
                    ${ticket.paymentStatus === 'completed' ? '✅ Paid' : ticket.paymentStatus === 'pending' ? '⏳ Pending' : '❌ Failed'}
                  </span>
                </div>
              ` : ''}

              <div class="details-box">
                <div class="detail-row">
                  <span>Product:</span>
                  <span><strong>${ticket.productType?.name || 'N/A'}</strong></span>
                </div>
                <div class="detail-row">
                  <span>Quantity:</span>
                  <span><strong>${ticket.quantityKg} kg</strong></span>
                </div>
                <div class="detail-row">
                  <span>Rate:</span>
                  <span><strong>₹${ticket.ratePerKg}/kg</strong></span>
                </div>
                <div class="detail-row">
                  <span>Processing Time:</span>
                  <span><strong>${ticket.totalTimeMinutes} mins</strong></span>
                </div>
                <div class="detail-row">
                  <span>Total Amount:</span>
                  <span style="color: #059669; font-size: 18px;"><strong>₹${ticket.totalPrice}</strong></span>
                </div>
              </div>

              <div style="background-color: #f9fafb; padding: 15px; border-radius: 8px;">
                <div class="detail-row" style="margin-bottom: 4px;">
                  <span>Booking Date:</span>
                  <span>${formatDateTime(ticket.createdAt)}</span>
                </div>
                ${ticket.estimatedStartTime ? `
                  <div class="detail-row" style="margin-bottom: 4px;">
                    <span>Est. Start:</span>
                    <span>${formatDateTime(ticket.estimatedStartTime)}</span>
                  </div>
                ` : ''}
                ${ticket.estimatedDeliveryTime ? `
                  <div class="detail-row" style="margin-bottom: 0;">
                    <span>Est. Delivery:</span>
                    <span>${formatDateTime(ticket.estimatedDeliveryTime)}</span>
                  </div>
                ` : ''}
              </div>

              <div class="footer">
                <p>Please keep this ticket safe</p>
                <p>Show this at the mill when your turn arrives</p>
                <p>Generated on ${formatDateTime(new Date())}</p>
              </div>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const viewTicketDetails = (ticket) => {
    setSelectedTicket(ticket);
  };

  const handlePayOnline = (ticket) => {
    setSelectedTicketForPayment(ticket);
    setShowPaymentModal(true);
  };

  const handlePayAtDelivery = async (ticket) => {
    if (window.confirm("Mark this order as 'Pay at Delivery'?\n\nYou can pay when you collect your processed goods.")) {
      try {
        await api.patch(`/users/orders/${ticket._id}/payment-method`, {
          paymentMethod: 'cash_on_delivery'
        });
        alert("✅ Payment method updated to 'Pay at Delivery'");
        // Refresh tickets
        const response = await api.get("/users/orders");
        setTickets(response.data);
        setLastFetchTime(Date.now());

        // Update localStorage cache
        localStorage.setItem('userTickets', JSON.stringify({
          data: response.data,
          timestamp: Date.now()
        }));
      } catch (err) {
        alert(`❌ Error: ${err.response?.data?.message || "Failed to update payment method"}`);
      }
    }
  };

  const handlePaymentSuccess = (paymentData) => {
    alert("✅ Payment successful! Your order has been confirmed.");
    // Refresh tickets to show updated payment status
    const fetchTickets = async () => {
      try {
        const response = await api.get("/users/orders");
        setTickets(response.data);
        setLastFetchTime(Date.now());

        // Update localStorage cache
        localStorage.setItem('userTickets', JSON.stringify({
          data: response.data,
          timestamp: Date.now()
        }));
      } catch (err) {
        console.error("Failed to refresh tickets:", err);
      }
    };
    fetchTickets();
  };

  if (isLoading) {
    return (
      <div>
        <UserNavbar />
        <div className="flex justify-center items-center min-h-screen">
          <div className="text-xl">Loading your tickets...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <UserNavbar />

      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">My Tickets</h1>
          <p className="text-gray-600">View and print all your rice mill service tickets</p>
        </div>

        {successMessage && (
          <div className="mb-4 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {tickets.length === 0 ? (
          <div className="bg-white shadow rounded-lg p-8 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">No tickets found</h3>
            <p className="text-gray-500 mb-4">You haven't made any bookings yet.</p>
            <button
              onClick={() => navigate("/product")}
              className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition"
            >
              Create Your First Booking
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tickets.map((ticket) => (
              <div key={ticket._id} className={`bg-white shadow-lg rounded-lg overflow-hidden hover:shadow-xl transition-shadow ${
                newBookingId === ticket._id ? 'ring-4 ring-green-400 ring-opacity-75' : ''
              }`}>
                {/* Ticket Header */}
                <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-lg">RICE MILL</h3>
                      <p className="text-green-100 text-sm">Service Ticket</p>
                    </div>
                    <div className="text-right">
                      <p className="text-green-100 text-xs">ID</p>
                      <p className="font-mono font-bold">{ticket._id.slice(-8).toUpperCase()}</p>
                    </div>
                  </div>
                </div>

                {/* Ticket Body */}
                <div className="p-4">
                  {/* Status and Payment */}
                  <div className="flex justify-between items-center mb-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(ticket.status)}`}>
                      {ticket.status}
                    </span>
                    {ticket.paymentStatus && (
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        ticket.paymentStatus === 'completed' ? 'bg-green-100 text-green-800' :
                        ticket.paymentStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {ticket.paymentStatus === 'completed' ? '✅ Paid' :
                         ticket.paymentStatus === 'pending' ? '⏳ Pending' : '❌ Failed'}
                      </span>
                    )}
                  </div>

                  {/* Product Details */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Product:</span>
                      <span className="font-medium">{ticket.productType?.name || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Quantity:</span>
                      <span className="font-medium">{ticket.quantityKg} kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Amount:</span>
                      <span className="font-bold text-green-600">₹{ticket.totalPrice}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Date:</span>
                      <span className="text-sm">{formatDateTime(ticket.createdAt)}</span>
                    </div>
                  </div>

                  {/* Payment Options - Show only for pending/confirmed orders without payment */}
                  {(ticket.status === 'pending' || ticket.status === 'confirmed') &&
                   (!ticket.paymentStatus || ticket.paymentStatus === 'pending') &&
                   ticket.paymentMethod !== 'cash_on_delivery' && (
                    <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-xs text-yellow-800 font-medium mb-2">Choose Payment Method:</p>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handlePayOnline(ticket)}
                          className="flex-1 bg-green-600 text-white py-2 px-3 rounded text-xs hover:bg-green-700 transition"
                        >
                          💳 Pay Online
                        </button>
                        <button
                          onClick={() => handlePayAtDelivery(ticket)}
                          className="flex-1 bg-orange-600 text-white py-2 px-3 rounded text-xs hover:bg-orange-700 transition"
                        >
                          🚚 Pay at Delivery
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Show COD status if selected */}
                  {ticket.paymentMethod === 'cash_on_delivery' && (
                    <div className="mt-3 p-2 bg-orange-50 border border-orange-200 rounded-lg">
                      <p className="text-xs text-orange-800 font-medium flex items-center">
                        🚚 Cash on Delivery Selected
                      </p>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="mt-4 flex space-x-2">
                    <button
                      onClick={() => viewTicketDetails(ticket)}
                      className="flex-1 bg-blue-600 text-white py-2 px-3 rounded text-sm hover:bg-blue-700 transition"
                    >
                      View Details
                    </button>
                    <button
                      onClick={() => printTicket(ticket)}
                      className="flex-1 bg-gray-600 text-white py-2 px-3 rounded text-sm hover:bg-gray-700 transition"
                    >
                      Print Ticket
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ticket Details Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            {/* Modal content - reuse the ticket design from Queue page */}
            <div className="relative bg-white shadow-2xl w-full">
              {/* Top section with perforated edge */}
              <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-6 rounded-t-lg relative">
                <div className="text-center">
                  <h1 className="text-2xl font-bold">RICE MILL</h1>
                  <p className="text-green-100 text-sm">Booking Ticket</p>
                </div>

                {/* Close button */}
                <button
                  onClick={() => setSelectedTicket(null)}
                  className="absolute top-4 right-4 text-white hover:text-gray-200"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>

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
                    {selectedTicket._id ? selectedTicket._id.slice(-8).toUpperCase() : 'N/A'}
                  </p>
                </div>

                {/* Status Badge */}
                <div className="text-center mb-6">
                  <span className={`px-4 py-2 rounded-full text-sm font-semibold uppercase tracking-wide ${getStatusColor(selectedTicket.status)}`}>
                    {selectedTicket.status}
                  </span>
                </div>

                {/* Payment Status */}
                {selectedTicket.paymentStatus && (
                  <div className="text-center mb-6">
                    <div className="text-sm text-gray-600 mb-1">Payment Status</div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      selectedTicket.paymentStatus === 'completed' ? 'bg-green-100 text-green-800' :
                      selectedTicket.paymentStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {selectedTicket.paymentStatus === 'completed' ? '✅ Paid' :
                       selectedTicket.paymentStatus === 'pending' ? '⏳ Pending' : '❌ Failed'}
                    </span>
                  </div>
                )}

                {/* Product Details */}
                <div className="border-2 border-dashed border-gray-200 p-4 mb-6 rounded-lg">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Product:</span>
                      <span className="font-semibold text-gray-800">
                        {selectedTicket.productType?.name || 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Quantity:</span>
                      <span className="font-semibold text-gray-800">{selectedTicket.quantityKg} kg</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Rate:</span>
                      <span className="font-semibold text-gray-800">₹{selectedTicket.ratePerKg}/kg</span>
                    </div>
                    <div className="flex justify-between items-center border-t pt-3">
                      <span className="text-gray-600 text-lg">Total Amount:</span>
                      <span className="font-bold text-xl text-green-600">
                        ₹{selectedTicket.totalPrice}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Time Information */}
                <div className="bg-gray-50 p-4 rounded-lg mb-6">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Processing Time:</span>
                      <span className="font-semibold">{selectedTicket.totalTimeMinutes} mins</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Booking Date:</span>
                      <span className="text-sm">{formatDateTime(selectedTicket.createdAt)}</span>
                    </div>
                    {selectedTicket.estimatedStartTime && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Est. Start:</span>
                        <span className="text-sm">{formatDateTime(selectedTicket.estimatedStartTime)}</span>
                      </div>
                    )}
                    {selectedTicket.estimatedDeliveryTime && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Est. Delivery:</span>
                        <span className="text-sm font-medium text-green-600">{formatDateTime(selectedTicket.estimatedDeliveryTime)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="text-center text-xs text-gray-500 mb-4">
                  <p>Please keep this ticket safe</p>
                  <p>Show this at the mill when your turn arrives</p>
                </div>

                {/* Payment Options in Modal */}
                {(selectedTicket.status === 'pending' || selectedTicket.status === 'confirmed') &&
                 (!selectedTicket.paymentStatus || selectedTicket.paymentStatus === 'pending') &&
                 selectedTicket.paymentMethod !== 'cash_on_delivery' && (
                  <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <h4 className="text-sm font-medium text-yellow-800 mb-3">Payment Required</h4>
                    <div className="space-y-2">
                      <button
                        onClick={() => {
                          setSelectedTicket(null);
                          handlePayOnline(selectedTicket);
                        }}
                        className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition font-medium"
                      >
                        💳 Pay Online Now
                      </button>
                      <button
                        onClick={() => {
                          handlePayAtDelivery(selectedTicket);
                          setSelectedTicket(null);
                        }}
                        className="w-full bg-orange-600 text-white py-2 rounded-lg hover:bg-orange-700 transition font-medium"
                      >
                        🚚 Choose Pay at Delivery
                      </button>
                    </div>
                  </div>
                )}

                {/* Show COD status in modal if selected */}
                {selectedTicket.paymentMethod === 'cash_on_delivery' && (
                  <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                    <p className="text-sm text-orange-800 font-medium flex items-center">
                      🚚 Payment Method: Cash on Delivery
                    </p>
                    <p className="text-xs text-orange-600 mt-1">
                      You can pay when you collect your processed goods.
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="space-y-2">
                  <button
                    onClick={() => printTicket(selectedTicket)}
                    className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition font-semibold"
                  >
                    Print This Ticket
                  </button>
                  <button
                    onClick={() => setSelectedTicket(null)}
                    className="w-full bg-gray-600 text-white py-2 rounded-lg hover:bg-gray-700 transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && selectedTicketForPayment && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false);
            setSelectedTicketForPayment(null);
          }}
          bookingData={selectedTicketForPayment}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
}