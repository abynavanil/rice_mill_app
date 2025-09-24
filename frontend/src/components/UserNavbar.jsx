import { useNavigate, useLocation } from "react-router-dom";

export default function UserNavbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <nav className="bg-green-600 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <h1 className="text-xl font-bold text-white">Rice Mill</h1>
            <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
              <button
                onClick={() => navigate("/product")}
                className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                  isActive("/product")
                    ? "bg-green-700 text-white"
                    : "text-green-100 hover:bg-green-500 hover:text-white"
                }`}
              >
                Book Service
              </button>
              <button
                onClick={() => navigate("/orders")}
                className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                  isActive("/orders")
                    ? "bg-green-700 text-white"
                    : "text-green-100 hover:bg-green-500 hover:text-white"
                }`}
              >
                My Orders
              </button>
              <button
                onClick={() => navigate("/tickets")}
                className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                  isActive("/tickets")
                    ? "bg-green-700 text-white"
                    : "text-green-100 hover:bg-green-500 hover:text-white"
                }`}
              >
                My Tickets
              </button>
              <button
                onClick={() => navigate("/notifications")}
                className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                  isActive("/notifications")
                    ? "bg-green-700 text-white"
                    : "text-green-100 hover:bg-green-500 hover:text-white"
                }`}
              >
                Notifications
              </button>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium transition"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}