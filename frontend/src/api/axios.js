import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5001/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Check if token is expired
const isTokenExpired = (token) => {
  if (!token) return true;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const currentTime = Date.now() / 1000;
    return payload.exp < currentTime;
  } catch (error) {
    console.error("Error checking token expiration:", error);
    return true;
  }
};

// Add request interceptor to automatically add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    // Check if token is expired before making request
    if (token && isTokenExpired(token)) {
      console.log("🔐 Token expired, removing from localStorage");
      localStorage.removeItem("token");
      localStorage.removeItem("isAdmin");
      window.location.href = "/login";
      return Promise.reject(new Error("Token expired"));
    }

    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;

    if (status === 401 || status === 403) {
      console.log(`🔐 Authentication error (${status}), clearing session`);
      localStorage.removeItem("token");
      localStorage.removeItem("isAdmin");

      // Show user-friendly message
      if (status === 403) {
        console.warn("Access forbidden - you may need to log in again");
      } else {
        console.warn("Authentication failed - redirecting to login");
      }

      // Redirect based on current path
      const currentPath = window.location.pathname;
      if (currentPath.startsWith('/admin')) {
        window.location.href = "/admin/login";
      } else {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
