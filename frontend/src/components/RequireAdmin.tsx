import { Navigate, Outlet } from "react-router";
import { useAuth } from "../auth/useAuth.ts";

/** Wraps admin routes, other users are sent back to the rooms list. */
export default function RequireAdmin() {
  const { user } = useAuth();

  if (user?.role !== "admin") return <Navigate to="/" replace />;
  return <Outlet />;
}
