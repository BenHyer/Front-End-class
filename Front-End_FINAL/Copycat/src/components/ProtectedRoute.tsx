import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/auth";

// Wraps admin-only routes. Logged out -> /login?next=<where you were going>.
export default function ProtectedRoute() {
  const { admin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <p className="text-slate-400">Checking login…</p>;
  if (!admin) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <Outlet />;
}
