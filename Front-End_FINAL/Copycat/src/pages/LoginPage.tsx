import { Navigate, useSearchParams } from "react-router";
import LoginForm from "../components/LoginForm";
import { useAuth } from "../context/auth";
import { nextPath } from "../lib/nextPath";
import { usePageTitle } from "../lib/usePageTitle";

export default function LoginPage() {
  usePageTitle("Admin login");
  const { admin } = useAuth();
  const [params] = useSearchParams();
  // Logged in (already, or just now): go where the user was heading.
  if (admin) return <Navigate to={nextPath(params)} replace />;
  return <LoginForm />;
}
