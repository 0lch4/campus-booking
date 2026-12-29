import { NavLink, Outlet } from "react-router";
import { useAuth } from "../auth/useAuth.ts";

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="header">
        <nav className="container nav">
          <NavLink to="/" className="brand">
            Campus Booking
          </NavLink>
          {user ? (
            <>
              <NavLink to="/" end>
                Rooms
              </NavLink>
              <NavLink to="/my-bookings">My bookings</NavLink>
              {user.role === "admin" && (
                <NavLink to="/admin/rooms">Manage rooms</NavLink>
              )}
              <span className="nav-end">{user.full_name}</span>
              <button type="button" className="link-button" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <NavLink to="/login" className="nav-end">
              Log in
            </NavLink>
          )}
        </nav>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
