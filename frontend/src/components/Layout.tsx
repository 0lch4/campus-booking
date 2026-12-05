import { NavLink, Outlet } from "react-router";

export default function Layout() {
  return (
    <>
      <header className="header">
        <nav className="container nav">
          <NavLink to="/" className="brand">
            Campus Booking
          </NavLink>
          <NavLink to="/" end>
            Rooms
          </NavLink>
          <NavLink to="/my-bookings">My bookings</NavLink>
          <NavLink to="/login" className="nav-end">
            Log in
          </NavLink>
        </nav>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
