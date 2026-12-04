
import { useState } from "react";
import { NavLink } from "react-router-dom";

function Sidebar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const role = (localStorage.getItem("role") || "")
    .replace("ROLE_", "")
    .toUpperCase();

  const closeMenu = () => setMenuOpen(false);

  const linkClass = ({ isActive }) =>
    `sd-btn ${isActive ? "active" : ""}`;

  return (
    <>
      <button
        type="button"
        className="sidebar-toggle"
        onClick={() => setMenuOpen((previous) => !previous)}
        aria-expanded={menuOpen}
        aria-controls="sidebar-navigation"
      >
        {menuOpen ? "✕ Close Menu" : "☰ Menu"}
      </button>

      {menuOpen && (
        <div
          className="sidebar-overlay"
          onClick={closeMenu}
          aria-hidden="true"
        />
      )}

      <aside
        id="sidebar-navigation"
        className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}
      >
        <h2>SYNQRA</h2>

        {/* USER */}
        {role !== "ADMIN" && (
          <>
            <NavLink
              className={linkClass}
              to="/Dashboard"
              onClick={closeMenu}
            >
              Dashboard
            </NavLink>

            <NavLink
              className={linkClass}
              to="/Orders"
              onClick={closeMenu}
            >
              Orders
            </NavLink>

            <NavLink
              className={linkClass}
              to="/Shipments"
              onClick={closeMenu}
            >
              Shipments
            </NavLink>
          </>
        )}

        {/* SUPPLIERS - ADMIN + USER */}
        <NavLink
          className={linkClass}
          to="/Suppliers"
          onClick={closeMenu}
        >
          Suppliers
        </NavLink>

        {/* ADMIN */}
        {role === "ADMIN" && (
          <>
            <NavLink
              className={linkClass}
              to="/Users"
              onClick={closeMenu}
            >
              Users
            </NavLink>

            <NavLink
              className={linkClass}
              to="/ActivityLogs"
              onClick={closeMenu}
            >
              Activity Logs
            </NavLink>
          </>
        )}
      </aside>
    </>
  );
}

export default Sidebar;
