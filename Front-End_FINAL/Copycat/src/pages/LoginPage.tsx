import { Navigate } from "react-router";
import LoginForm from "../components/LoginForm";
import { useAuth } from "../context/auth";

export default function LoginPage() {
  const { admin } = useAuth();
  // Already logged in: nothing to do here.
  if (admin) return <Navigate to="/" replace />;
  return <LoginForm />;
}
