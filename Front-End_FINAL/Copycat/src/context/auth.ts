// The auth context object and its hook. The provider is in AuthProvider.tsx.
import { createContext, useContext } from "react";
import type { Admin } from "../types";

export type AuthValue = {
  admin: Admin | null;
  token: string | null;
  isLoading: boolean; // true while checking a saved token on startup
  login(login: string, password: string): Promise<void>;
  signup(username: string, email: string, password: string): Promise<void>;
  logout(): void;
};

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
