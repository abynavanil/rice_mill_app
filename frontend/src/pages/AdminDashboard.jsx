import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [confirmedOrders, setConfirmedOrders] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const navigate = useNavigate();

  const [newProduct, setNewProduct] = useState({
    name: "",
    pricePerKg: "",
    timePerKgMinutes: "",
  });

  const [powerCutMessage, setPowerCutMessage] = useState("");
  const [activePowerCut, setActivePowerCut] = useState(null);

  useEffect(() => {
    // The AdminProtectedRoute now handles authentication checks before this component renders.
    // We just need to load data based on the active tab.
    loadData(activeTab);
  }, [activeTab]);

  const loadData = async (tab) => {
    setIsLoading(true);
    try {
      // Clear any previous errors when starting a new load
      setError("");

      if (tab === "dashboard") {
        const { data } = await api.get("/admin/stats");
        setStats(data);
        setActivePowerCut(data.powerCut);
      } else if (tab === "products") {
        const { data } = await api.get("/admin/products");
        setProducts(Array.isArray(data) ? data : []);
      } else if (tab === "users") {
        const { data } = await api.get("/admin/users");
        setUsers(Array.isArray(data) ? data : []);
      } else if (tab === "pending-orders") {
        try {
          const { data } = await api.get("/admin/bookings");
          const pending = Array.isArray(data) ? data.filter(booking => booking.status === 'pending') : [];
          setPendingOrders(pending);
        } catch (bookingErr) {
          console.log("No bookings found or error loading bookings:", bookingErr.message);
          setPendingOrders([]);
        }
      } else if (tab === "confirmed-orders") {
        try {
          const { data } = await api.get("/admin/bookings");
          const confirmed = Array.isArray(data) ? data.filter(booking => booking.status === 'confirmed' || booking.status === 'delivered') : [];
          setConfirmedOrders(confirmed);
        } catch (bookingErr) {
          console.log("No bookings found or error loading bookings:", bookingErr.message);
          setConfirmedOrders([]);
        }
      } else if (tab === "powercut") {
        const { data } = await api.get("/admin/stats");
        setActivePowerCut(data.powerCut);
      }
    } catch (err) {
      console.error("Error loading data for tab:", tab, err);
      setError(err.response?.data?.message || "Failed to load data");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await api.post("/admin/products", newProduct);
      setNewProduct({ name: "", pricePerKg: "", timePerKgMinutes: "" });
      loadData(activeTab);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add product");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartPowerCut = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await api.post("/admin/powercut/start", {
        message: powerCutMessage || "⚠️ Power cut at the mill. Please wait for updates."
      });
      setActivePowerCut(response.data.powerCut);
      setPowerCutMessage("");
      setError("");
      alert("Power cut notification sent to all affected users!");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to start power cut");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEndPowerCut = async () => {
    setIsLoading(true);
    try {
      await api.post("/admin/powercut/end");
      setActivePowerCut(null);
      setError("");
      alert("Power restoration notification sent to all users!");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to end power cut");
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmBooking = async (bookingId) => {
    setIsLoading(true);
    try {
      await api.post(`/admin/bookings/${bookingId}/confirm`);
      loadData(activeTab);
      alert("Booking confirmed and user notified!");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to confirm booking");
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkAsDelivered = async (bookingId) => {
    if (window.confirm("Mark this booking as delivered? This will notify the customer that their order has been delivered.")) {
      setIsLoading(true);
      try {
        await api.post(`/admin/bookings/${bookingId}/deliver`);
        loadData(activeTab);
        alert("✅ Booking marked as delivered and customer notified!");
      } catch (err) {
        setError(err.response?.data?.message || "Failed to mark as delivered");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleResetQueue = async () => {
    setIsLoading(true);
    try {
      const response = await api.post("/admin/bookings/reset-queue");
      alert(response.data.message);
      loadData(activeTab);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reset queue timing");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearAllBookings = async () => {
    if (window.confirm("Are you sure you want to clear ALL bookings? This action cannot be undone.")) {
      setIsLoading(true);
      try {
        const response = await api.delete("/admin/bookings/clear-all");
        const result = response.data;

        // Create detailed feedback message
        let message = result.message;
        if (result.statusBreakdown && Object.keys(result.statusBreakdown).length > 0) {
          const statusDetails = Object.entries(result.statusBreakdown)
            .map(([status, count]) => `${status}: ${count}`)
            .join(', ');
          message += `\n\nBreakdown: ${statusDetails}`;
        }

        if (result.remainingBookings > 0) {
          message += `\n\n⚠️ Warning: ${result.remainingBookings} bookings still remain. Please check the debug endpoint or contact support.`;
        } else {
          message += `\n\n✅ All bookings successfully cleared.`;
        }

        alert(message);

        // Refresh all data to reflect changes
        if (activeTab === "dashboard") {
          loadData("dashboard");
        } else {
          loadData(activeTab);
          // Also refresh dashboard stats
          loadData("dashboard");
        }
      } catch (err) {
        setError(err.response?.data?.message || "Failed to clear bookings");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("isAdmin");
    navigate("/admin/login");
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <h1 className="text-xl font-bold">Admin Dashboard</h1>
              </div>
              <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${
                    activeTab === "dashboard"
                      ? "border-blue-500 text-gray-900"
                      : "border-transparent text-gray-500"
                  }`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setActiveTab("products")}
                  className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${
                    activeTab === "products"
                      ? "border-blue-500 text-gray-900"
                      : "border-transparent text-gray-500"
                  }`}
                >
                  Products
                </button>
                <button
                  onClick={() => setActiveTab("users")}
                  className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${
                    activeTab === "users"
                      ? "border-blue-500 text-gray-900"
                      : "border-transparent text-gray-500"
                  }`}
                >
                  Users
                </button>
                <button
                  onClick={() => setActiveTab("pending-orders")}
                  className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${
                    activeTab === "pending-orders"
                      ? "border-blue-500 text-gray-900"
                      : "border-transparent text-gray-500"
                  }`}
                >
                  Pending Orders
                </button>
                <button
                  onClick={() => setActiveTab("confirmed-orders")}
                  className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${
                    activeTab === "confirmed-orders"
                      ? "border-blue-500 text-gray-900"
                      : "border-transparent text-gray-500"
                  }`}
                >
                  Confirmed & Delivered
                </button>
                <button
                  onClick={() => setActiveTab("powercut")}
                  className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${
                    activeTab === "powercut"
                      ? "border-blue-500 text-gray-900"
                      : "border-transparent text-gray-500"
                  }`}
                >
                  Power Cut
                </button>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="ml-4 px-4 py-2 text-sm text-red-600 hover:text-red-800"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-4">Loading...</div>
        ) : (
          <div>
            {activeTab === "dashboard" && stats && (
              <div>
                <h2 className="text-2xl font-semibold text-gray-800 mb-6">Overview</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Total Users Card */}
                  <div className="bg-white overflow-hidden shadow rounded-lg">
                    <div className="p-5">
                      <div className="flex items-center">
                        <div className="ml-5 w-0 flex-1">
                          <dl>
                            <dt className="text-sm font-medium text-gray-500 truncate">Total Customers</dt>
                            <dd className="text-3xl font-semibold text-gray-900">{stats.users.total}</dd>
                          </dl>
                        </div>
                      </div>
                    </div>
                  </div>
                  {/* Total Products Card */}
                  <div className="bg-white overflow-hidden shadow rounded-lg">
                    <div className="p-5">
                      <div className="flex items-center">
                        <div className="ml-5 w-0 flex-1">
                          <dl>
                            <dt className="text-sm font-medium text-gray-500 truncate">Total Products</dt>
                            <dd className="text-3xl font-semibold text-gray-900">{stats.products.total}</dd>
                          </dl>
                        </div>
                      </div>
                    </div>
                  </div>
                  {/* Active Bookings Card */}
                  <div className="bg-white overflow-hidden shadow rounded-lg">
                    <div className="p-5">
                      <div className="flex items-center">
                        <div className="ml-5 w-0 flex-1">
                          <dl>
                            <dt className="text-sm font-medium text-gray-500 truncate">Active Bookings</dt>
                            <dd className="text-3xl font-semibold text-gray-900">{stats.bookings.active || stats.bookings.pending}</dd>
                            <dd className="text-sm text-gray-500">
                              Pending: {stats.bookings.pending} | Confirmed: {stats.bookings.confirmed || 0}
                            </dd>
                            {stats.bookings.total > 0 && (
                              <dd className="text-xs text-gray-400">
                                Total: {stats.bookings.total} | Completed: {stats.bookings.completed || 0}
                              </dd>
                            )}
                          </dl>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {stats.powerCut && (
                   <div className="mt-8 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4" role="alert">
                      <p className="font-bold">Active Power Cut</p>
                      <p>{stats.powerCut.message}</p>
                      <p className="text-sm">Started at: {new Date(stats.powerCut.startTime).toLocaleString()}</p>
                   </div>
                )}
              </div>
            )}

            {activeTab === "products" && (
              <div>
                <form onSubmit={handleAddProduct} className="mb-8 bg-white shadow rounded-lg p-4">
                  <h3 className="text-lg font-medium mb-4">Add New Product</h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <input
                      type="text"
                      placeholder="Product Name"
                      value={newProduct.name}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, name: e.target.value })
                      }
                      className="px-3 py-2 border rounded-md"
                      required
                    />
                    <input
                      type="number"
                      placeholder="Price per Kg"
                      value={newProduct.pricePerKg}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, pricePerKg: e.target.value })
                      }
                      className="px-3 py-2 border rounded-md"
                      required
                    />
                    <input
                      type="number"
                      placeholder="Time per Kg (minutes)"
                      value={newProduct.timePerKgMinutes}
                      onChange={(e) =>
                        setNewProduct({
                          ...newProduct,
                          timePerKgMinutes: e.target.value,
                        })
                      }
                      className="px-3 py-2 border rounded-md"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="mt-4 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700"
                  >
                    {isLoading ? "Adding..." : "Add Product"}
                  </button>
                </form>

                <div className="bg-white shadow rounded-lg">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Price/Kg
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Time/Kg
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {products.map((product) => (
                        <tr key={product._id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {product.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            ₹{product.pricePerKg}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {product.timePerKgMinutes} min
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "users" && (
              <div className="bg-white shadow rounded-lg">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Role
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {users.map((user) => (
                      <tr key={user._id}>
                        <td className="px-6 py-4 whitespace-nowrap">{user.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {user.email}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {user.role === 'admin' ? "Admin" : "Customer"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "pending-orders" && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-semibold text-gray-800">Pending Orders</h2>
                  <div className="space-x-3">
                    <button
                      onClick={handleResetQueue}
                      disabled={isLoading}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
                    >
                      {isLoading ? "Resetting..." : "Reset Queue Timing"}
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          const response = await api.get("/admin/bookings/debug");
                          console.log("Debug Info:", response.data);
                          alert(`Debug Info (check console for details):\nTotal: ${response.data.totalBookings}\nStatus breakdown: ${JSON.stringify(response.data.statusBreakdown.map(s => `${s.status}: ${s.count}`), null, 2)}`);
                        } catch (err) {
                          alert("Failed to fetch debug info: " + (err.response?.data?.message || err.message));
                        }
                      }}
                      disabled={isLoading}
                      className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 disabled:opacity-50 transition"
                    >
                      Debug Info
                    </button>
                    <button
                      onClick={async () => {
                        const email = prompt("Enter email to test (or leave blank for default):");
                        try {
                          setIsLoading(true);
                          const response = await api.post("/admin/test-email", { email });
                          alert(`✅ Test email sent successfully!\nSent to: ${response.data.sentTo}\n\nCheck your email inbox and spam folder.`);
                        } catch (err) {
                          alert("❌ Test email failed: " + (err.response?.data?.message || err.message));
                        } finally {
                          setIsLoading(false);
                        }
                      }}
                      disabled={isLoading}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
                    >
                      Test Email
                    </button>
                    <button
                      onClick={async () => {
                        if (window.confirm("⚠️ FORCE CLEANUP: This will remove ALL bookings including corrupted ones. Are you sure?")) {
                          setIsLoading(true);
                          try {
                            const response = await api.delete("/admin/bookings/force-cleanup");
                            const result = response.data;

                            let message = `${result.message}\n\n`;
                            message += `📊 Total bookings found: ${result.totalBookingsFound}\n`;
                            message += `❌ Corrupted bookings: ${result.corruptedBookingsIdentified}\n`;
                            message += `🗑️ Deleted: ${result.deletedCount}\n`;
                            message += `📋 Remaining: ${result.remainingCount}\n`;

                            if (result.success) {
                              message += `\n✅ All bookings successfully removed!`;
                            } else {
                              message += `\n⚠️ Some bookings may still remain.`;
                            }

                            alert(message);

                            // Clear any previous errors
                            setError("");

                            // Refresh all relevant data
                            if (activeTab === "pending-orders" || activeTab === "confirmed-orders") {
                              // Reload current tab data
                              loadData(activeTab);
                              // Also refresh dashboard stats
                              loadData("dashboard");
                            } else {
                              loadData(activeTab);
                            }
                          } catch (err) {
                            setError(err.response?.data?.message || "Failed to force cleanup bookings");
                          } finally {
                            setIsLoading(false);
                          }
                        }
                      }}
                      disabled={isLoading}
                      className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50 transition"
                    >
                      {isLoading ? "Force Cleaning..." : "Force Cleanup Corrupted"}
                    </button>
                    <button
                      onClick={handleClearAllBookings}
                      disabled={isLoading}
                      className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 transition"
                    >
                      {isLoading ? "Clearing..." : "Clear All Bookings"}
                    </button>
                  </div>
                </div>

                <div className="bg-white shadow rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          User
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Product
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Quantity
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Total Price
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Est. Start Time
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {pendingOrders.map((booking) => (
                        <tr key={booking._id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {booking.user?.name || 'N/A'}
                              </div>
                              <div className="text-sm text-gray-500">
                                {booking.user?.email || 'N/A'}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">
                              {booking.productType?.name || 'N/A'}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {booking.quantityKg} kg
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            ₹{booking.totalPrice}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {booking.estimatedStartTime ? new Date(booking.estimatedStartTime).toLocaleString() : 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => handleConfirmBooking(booking._id)}
                              disabled={isLoading}
                              className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700 disabled:opacity-50"
                            >
                              {isLoading ? "Confirming..." : "Confirm"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {pendingOrders.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No pending orders found
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "confirmed-orders" && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-semibold text-gray-800">Confirmed & Delivered Orders</h2>
                </div>

                <div className="bg-white shadow rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          User
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Product
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Quantity
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Total Price
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Confirmed Date
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {confirmedOrders.map((booking) => (
                        <tr key={booking._id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {booking.user?.name || 'N/A'}
                              </div>
                              <div className="text-sm text-gray-500">
                                {booking.user?.email || 'N/A'}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">
                              {booking.productType?.name || 'N/A'}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {booking.quantityKg} kg
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            ₹{booking.totalPrice}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                              booking.status === 'delivered'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {booking.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {booking.updatedAt ? new Date(booking.updatedAt).toLocaleString() : 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            {booking.status === 'confirmed' ? (
                              <button
                                onClick={() => handleMarkAsDelivered(booking._id)}
                                disabled={isLoading}
                                className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700 disabled:opacity-50"
                              >
                                {isLoading ? "Processing..." : "Mark as Delivered"}
                              </button>
                            ) : (
                              <span className="text-gray-400">
                                {booking.status === 'delivered' ? '✅ Delivered' : 'N/A'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {confirmedOrders.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No confirmed orders found
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "powercut" && (
              <div>
                <h2 className="text-2xl font-semibold text-gray-800 mb-6">Power Cut Management</h2>

                {activePowerCut ? (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
                    <div className="flex items-center mb-4">
                      <div className="flex-shrink-0">
                        <svg className="h-8 w-8 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <h3 className="text-lg font-medium text-red-800">Active Power Cut</h3>
                        <p className="text-red-700">{activePowerCut.message}</p>
                        <p className="text-sm text-red-600 mt-1">
                          Started: {new Date(activePowerCut.startTime).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleEndPowerCut}
                      disabled={isLoading}
                      className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 disabled:opacity-50 transition"
                    >
                      {isLoading ? "Ending..." : "End Power Cut & Notify Users"}
                    </button>
                  </div>
                ) : (
                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Start Power Cut Notification</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Send a power cut notification to all users with active bookings. They will receive the message via email.
                    </p>

                    <form onSubmit={handleStartPowerCut}>
                      <div className="mb-4">
                        <label htmlFor="powerCutMessage" className="block text-sm font-medium text-gray-700 mb-2">
                          Custom Message (Optional)
                        </label>
                        <textarea
                          id="powerCutMessage"
                          rows={3}
                          value={powerCutMessage}
                          onChange={(e) => setPowerCutMessage(e.target.value)}
                          placeholder="⚠️ Power cut at the mill. Please wait for updates."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isLoading}
                        className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 transition"
                      >
                        {isLoading ? "Sending..." : "Start Power Cut & Send Notifications"}
                      </button>
                    </form>
                  </div>
                )}

                <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-blue-800 mb-2">How it works:</h4>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• Notifications are sent to users with pending/processing bookings</li>
                    <li>• New bookings during power cut will be marked as "delayed"</li>
                    <li>• Users receive email notifications with the custom message</li>
                    <li>• When power is restored, all affected users are notified</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}