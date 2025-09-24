import { Navigate, Outlet } from "react-router-dom";

const UserProtectedRoute = () => {
  const token = localStorage.getItem("token");

  // If a token exists, the user is considered authenticated.
  // This protects routes for any logged-in user (customer or admin).
  if (token) {
    return <Outlet />; // Render the nested routes (e.g., Product, Queue)
  }

  // If not authenticated, redirect to the user login page.
  return <Navigate to="/login" replace />;
};

export default UserProtectedRoute;
