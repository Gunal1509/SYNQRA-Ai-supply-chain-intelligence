
import "../styles/Dashboardlayout.css";
import { useNavigate } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import { getMyNotifications } from "../Services/service";

const Navbar = () => {
  const navigate = useNavigate();

  const [unreadCount, setUnreadCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  const userId = localStorage.getItem("userId");
  const role = (localStorage.getItem("role") || "user")
    .replace("ROLE_", "")
    .toLowerCase();

  const loadUnreadCount = useCallback(async () => {
    if (!userId) {
      setUnreadCount(0);
      return;
    }

    try {
      const data = await getMyNotifications(userId);
      const notificationList = Array.isArray(data) ? data : [];

      const unread = notificationList.filter(
        (item) => !(item.read ?? item.isRead ?? false)
      ).length;

      setUnreadCount(unread);
    } catch (error) {
      console.error("Notification error:", error);
    }
  }, [userId]);

  useEffect(() => {
    loadUnreadCount();

    const interval = setInterval(loadUnreadCount, 30000);

    return () => clearInterval(interval);
  }, [loadUnreadCount]);

  const openNotifications = () => {
    setMenuOpen(false);
    navigate("/notifications");
  };

  const handleLogout = () => {
    setMenuOpen(false);
    navigate("/Login");
  };

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <h1>SYNQRA</h1>
      </div>

      <button
        type="button"
        className="navbar-menu-toggle"
        onClick={() => setMenuOpen((previous) => !previous)}
        aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={menuOpen}
        aria-controls="navbar-actions"
      >
        {menuOpen ? "✕" : "☰"}
      </button>

      <div
        id="navbar-actions"
        className={`navbar-right ${menuOpen ? "is-open" : ""}`}
      >
        <button
          type="button"
          className="notification-btn"
          onClick={openNotifications}
          title="Notifications"
          aria-label={`Notifications, ${unreadCount} unread`}
        >
          <span aria-hidden="true">🔔</span>

          {unreadCount > 0 && (
            <span className="notification-count">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        <span className="navbar-role" title={`Logged in as ${role}`}>
          {role}
        </span>

        <button
          type="button"
          className="navbar-logout"
          onClick={handleLogout}
          title="Logout"
        >
          Logout
        </button>
      </div>
    </header>
  );
};

export default Navbar;
