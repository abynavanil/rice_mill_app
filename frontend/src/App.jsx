import { BrowserRouter, Routes, Route } from "react-router-dom";
import './index.css';

import Register from "./pages/Register";
import Product from "./pages/Product";
import Login from "./pages/Login";
import Queue from "./pages/Queue";
import UserOrders from "./pages/UserOrders";
import UserTickets from "./pages/UserTickets";
import UserNotifications from "./pages/UserNotifications";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminProtectedRoute from "./components/AdminProtectedRoute";
import UserProtectedRoute from "./components/UserProtectedRoute";

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div>
        <Routes>
          {/* Public Routes - accessible to everyone */}
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Protected User Routes */}
          <Route element={<UserProtectedRoute />}>
            <Route path="/product" element={<Product />} />
            <Route path="/queue" element={<Queue />} />
            <Route path="/orders" element={<UserOrders />} />
            <Route path="/tickets" element={<UserTickets />} />
            <Route path="/notifications" element={<UserNotifications />} />
          </Route>

          {/* Protected Admin Route */}
          <Route element={<AdminProtectedRoute />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
          </Route>

          {/* Catch-all for 404 Not Found */}
          <Route path="*" element={<h1 className="text-center text-2xl mt-10">404: Page Not Found</h1>} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}