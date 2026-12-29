import { NavLink, Outlet } from "react-router";
import { useAuth } from "../auth/useAuth.ts";
import Icon from "./Icon.tsx";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((part) => /^\p{Lu}/u.test(part))
    .map((part) => part[0])
    .slice(0, 2)
    .join("");
}

export default function Layout() {
  const { user, logout } = useAuth();

  // Login + register get a simple centered page, without the sidebar
  if (!user) {
    return (
      <div className="auth-shell">
        <NavLink to="/" className="brand">
          <span className="brand-mark">
            <Icon name="calendar" size={18} />
          </span>
          Campus Booking
        </NavLink>
        <main className="auth-main">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand">
          <span className="brand-mark">
            <Icon name="calendar" size={18} />
          </span>
          Campus Booking
        </NavLink>
        <nav className="nav" aria-label="Main">
          <NavLink to="/" end>
            <Icon name="building" />
            Rooms
          </NavLink>
          <NavLink to="/equipment">
            <Icon name="box" />
            Equipment
          </NavLink>
          <NavLink to="/my-bookings">
            <Icon name="list" />
            My bookings
          </NavLink>
          {user.role === "admin" && (
            <>
              <p className="nav-section">Admin</p>
              <NavLink to="/admin/rooms">
                <Icon name="settings" />
                Manage rooms
              </NavLink>
              <NavLink to="/admin/equipment">
                <Icon name="laptop" />
                Manage equipment
              </NavLink>
            </>
          )}
        </nav>
        <div className="user-card">
          <span className="avatar">{initials(user.full_name) || "?"}</span>
          <div className="user-info">
            <strong>{user.full_name}</strong>
            <span>{user.role === "admin" ? "Administrator" : user.email}</span>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={logout}
            aria-label="Log out"
            title="Log out"
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
