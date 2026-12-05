import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../auth/useAuth.ts";

/** Wraps routes that need a logged in user, others are sent to /login. */
export default function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p>Loading…</p>;
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
