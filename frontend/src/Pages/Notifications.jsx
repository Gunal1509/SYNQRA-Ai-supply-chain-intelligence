
import React, { useCallback, useEffect, useState } from "react";
import {
  getMyNotifications,
  markNotificationRead
} from "../Services/service";
import LoadingSpinner from "../Components/LoadingSpinner";
import EmptyState from "../Components/EmptyState";
import ErrorState from "../Components/ErrorState";
import "../styles/Notification.css";

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [readingId, setReadingId] = useState(null);
  const [readError, setReadError] = useState("");

  const userId = localStorage.getItem("userId");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      if (!userId) {
        throw new Error("User session not found. Please log in again.");
      }

      const data = await getMyNotifications(userId);
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error loading notifications:", err);
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleRead = async (id) => {
    if (readingId !== null) return;

    setReadingId(id);
    setReadError("");

    try {
      await markNotificationRead(id);

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id
            ? { ...item, read: true, isRead: true }
            : item
        )
      );
    } catch (err) {
      console.error("Error marking notification as read:", err);
      setReadError(
        err.response?.data?.message ||
        "Unable to mark notification as read. Please try again."
      );
    } finally {
      setReadingId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading notifications..." />;
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={loadNotifications}
      />
    );
  }

  return (
    <div className="notifications-page">
      <h2>Notifications</h2>

      {readError && (
        <p className="notification-error" role="alert">
          {readError}
        </p>
      )}

      {notifications.length === 0 ? (
        <EmptyState message="No notifications yet. You're all caught up!" />
      ) : (
        notifications.map((item) => {
          const isRead = item.read ?? item.isRead ?? false;

          return (
            <div
              key={item.id}
              className={`notification-card ${
                isRead ? "read" : "unread"
              }`}
            >
              <div>
                <strong>{item.type}</strong>
                <p>{item.message}</p>
                <small>
                  {item.createdAt
                    ? new Date(item.createdAt).toLocaleString()
                    : ""}
                </small>
              </div>

              {!isRead && (
                <button
                  type="button"
                  onClick={() => handleRead(item.id)}
                  disabled={readingId !== null}
                >
                  {readingId === item.id
                    ? "Updating..."
                    : "Mark as read"}
                </button>
              )}
            </div>
          );
        })
      )}
    </div>
  );
};

export default Notifications;
