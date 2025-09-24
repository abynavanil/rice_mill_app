import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import UserNavbar from "../components/UserNavbar";

export default function UserNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          navigate("/");
          return;
        }

        const response = await api.get("/users/notifications");
        setNotifications(response.data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to fetch notifications");
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/");
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchNotifications();
  }, [navigate]);

  const markAsRead = async (notificationId) => {
    try {
      await api.patch(`/users/notifications/${notificationId}/read`);
      setNotifications(prev =>
        prev.map(notification =>
          notification._id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      );
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  const formatDateTime = (isoString) => {
    if (!isoString) return "N/A";
    return new Date(isoString).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'power_cut':
        return '⚡';
      case 'booking_confirmation':
        return '✅';
      case 'booking_update':
        return '📋';
      default:
        return '📢';
    }
  };

  const getNotificationColor = (type, isRead) => {
    const opacity = isRead ? 'opacity-75' : '';
    switch (type) {
      case 'power_cut':
        return `bg-red-50 border-red-200 ${opacity}`;
      case 'booking_confirmation':
        return `bg-green-50 border-green-200 ${opacity}`;
      case 'booking_update':
        return `bg-blue-50 border-blue-200 ${opacity}`;
      default:
        return `bg-gray-50 border-gray-200 ${opacity}`;
    }
  };

  if (isLoading) {
    return (
      <div>
        <UserNavbar />
        <div className="flex justify-center items-center min-h-screen">
          <div className="text-xl">Loading notifications...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <UserNavbar />

      <div className="max-w-4xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-600">Stay updated with mill operations and your bookings</p>
        </div>

        {error && (
          <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {notifications.length === 0 ? (
          <div className="bg-white shadow rounded-lg p-8 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications</h3>
            <p className="text-gray-500">You'll see important updates and alerts here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {notifications.map((notification) => (
              <div
                key={notification._id}
                className={`border rounded-lg p-4 transition-all duration-200 ${getNotificationColor(notification.type, notification.isRead)} ${
                  !notification.isRead ? 'border-l-4' : ''
                } cursor-pointer hover:shadow-md`}
                onClick={() => !notification.isRead && markAsRead(notification._id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1">
                    <div className="text-2xl">{getNotificationIcon(notification.type)}</div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h3 className={`text-lg font-medium ${!notification.isRead ? 'text-gray-900' : 'text-gray-700'}`}>
                          {notification.title}
                        </h3>
                        {!notification.isRead && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            New
                          </span>
                        )}
                      </div>
                      <p className={`mt-1 ${!notification.isRead ? 'text-gray-800' : 'text-gray-600'}`}>
                        {notification.message}
                      </p>
                      <div className="mt-2 flex items-center space-x-4 text-sm text-gray-500">
                        <span>{formatDateTime(notification.createdAt)}</span>
                        <span className="capitalize">{notification.type.replace('_', ' ')}</span>
                        {notification.relatedBooking && (
                          <span>
                            Booking: {notification.relatedBooking._id?.slice(-8).toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {!notification.isRead && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        markAsRead(notification._id);
                      }}
                      className="ml-4 text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {notifications.length > 0 && (
          <div className="mt-8 text-center">
            <button
              onClick={() => navigate("/orders")}
              className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition"
            >
              View My Orders
            </button>
          </div>
        )}
      </div>
    </div>
  );
}