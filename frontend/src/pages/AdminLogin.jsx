import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function AdminLogin() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    
    // Always clear old session data before a new login attempt
    localStorage.removeItem("token");
    localStorage.removeItem("isAdmin");
    
    try {
      const { data } = await api.post("/admin/login", formData);

      // Explicitly check for a valid admin response before proceeding.
      if (data && data.token && data.role === "admin") {
        localStorage.setItem("token", data.token);
        localStorage.setItem("isAdmin", "true");
        navigate("/admin/dashboard"); // Redirect to the admin dashboard on success
      } else {
        // Handle cases where login might succeed but the user is not an admin.
        localStorage.removeItem("token");
        localStorage.removeItem("isAdmin");
        setError("Login failed: Not a valid admin account.");
      }
    } catch (err) {
      // Clear any stored tokens on failed login
      localStorage.removeItem("token");
      localStorage.removeItem("isAdmin");
      const errorMessage = err.response?.data?.message || "Invalid admin credentials";
      setError(errorMessage);
      console.error("Admin login error:", errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <h2 className="text-3xl font-bold text-center text-gray-800 mb-8">
          Admin Login
        </h2>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Email
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Password
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <button type="submit" disabled={isLoading} className="w-full bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 transition-colors">
            {isLoading ? "Signing in..." : "Sign In as Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}