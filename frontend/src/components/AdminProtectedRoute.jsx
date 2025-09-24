import { Navigate, Outlet } from "react-router-dom";

const AdminProtectedRoute = () => {
  const token = localStorage.getItem("token");
  const isAdmin = localStorage.getItem("isAdmin");

  // An admin must have a token AND the isAdmin flag set during login.
  if (token && isAdmin) {
    return <Outlet />; // Render the nested route (e.g., AdminDashboard)
  }

  // If not authenticated as admin, redirect to the admin login page.
  return <Navigate to="/admin/login" replace />;
};

export default AdminProtectedRoute;
