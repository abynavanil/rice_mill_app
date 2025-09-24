import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import UserNavbar from "../components/UserNavbar";

export default function Product() {
  const [products, setProducts] = useState([]);
  const [bookingData, setBookingData] = useState({
    productId: "",
    quantityKg: "",
  });

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // Fetch products on component mount
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await api.get("/users/products");
        setProducts(response.data);
        if (response.data.length > 0) {
          setBookingData(prev => ({ ...prev, productId: response.data[0]._id }));
        }
      } catch (err) {
        console.error("Error fetching products:", err);
        setError("Failed to load products");
      }
    };

    fetchProducts();
  }, []);

  const handleChange = (e) => {
    if (e.target.name === "quantityKg" && e.target.value < 0) {
      return;
    }
    setBookingData({
      ...bookingData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      // Check authentication
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Please log in to create a booking");
        navigate("/login");
        return;
      }

      // Create booking using API instance
      const response = await api.post("/bookings", bookingData);

      // Redirect to tickets page to view the created booking
      navigate("/tickets", {
        state: {
          newBooking: response.data.booking,
          message: "✅ Booking created successfully! You can now choose your payment method below."
        }
      });
      
    } catch (err) {
      console.error("Booking error:", err);
      setError(err.response?.data?.message || "Failed to create booking");
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="min-h-screen bg-gray-100">
      <UserNavbar />
      <div className="flex justify-center items-center min-h-screen bg-gray-100 pt-16">
        <form
          onSubmit={handleSubmit}
          className="bg-white p-8 rounded-2xl shadow-lg w-96"
        >
        <h2 className="text-2xl font-bold mb-6 text-center">Create a Booking</h2>

        {error && (
          <p className="text-red-500 text-sm mb-4 text-center">{error}</p>
        )}

        <label htmlFor="productId" className="block text-sm font-medium text-gray-700 mb-1">
          Product Type
        </label>
        <select
          name="productId"
          id="productId"
          value={bookingData.productId}
          onChange={handleChange}
          className="w-full px-4 py-2 mb-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          disabled={isLoading}
          required
        >
          <option value="">Select a product</option>
          {products.map((product) => (
            <option key={product._id} value={product._id}>
              {product.name} - ₹{product.pricePerKg}/kg ({product.timePerKgMinutes} min/kg)
            </option>
          ))}
        </select>

        <label htmlFor="quantityKg" className="block text-sm font-medium text-gray-700 mb-1">
          Quantity (kg)
        </label>
        <input
          type="number"
          name="quantityKg"
          id="quantityKg"
          placeholder="e.g., 50"
          value={bookingData.quantityKg}
          onChange={handleChange}
          className="w-full px-4 py-2 mb-6 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          required
          disabled={isLoading}
        />

        <button
          type="submit"
          className="w-full bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 transition disabled:opacity-50"
          disabled={isLoading}
        >
          {isLoading ? "Creating Booking..." : "Create Booking"}
        </button>
      </form>
      </div>

    </div>
  );
}
