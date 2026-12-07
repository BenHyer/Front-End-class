// =====================================================================
// AuthProvider: who is logged in, for the whole app
// =====================================================================
// The token lives in localStorage so a refresh keeps you logged in. On
// startup a saved token is checked with GET /api/auth/me.
// ---------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { fetchMe, loginRequest, signupRequest, TOKEN_KEY, type AuthResponse } from "../api";
import type { Admin } from "../types";
import { AuthContext, type AuthValue } from "./auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [isLoading, setIsLoading] = useState(() => localStorage.getItem(TOKEN_KEY) !== null);

  // Check a saved token once, on startup.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    fetchMe()
      .then(({ admin }) => setAdmin(admin))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const save = useCallback(({ token, admin }: AuthResponse) => {
    localStorage.setItem(TOKEN_KEY, token);
    setToken(token);
    setAdmin(admin);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      admin,
      token,
      isLoading,
      login: async (login, password) => save(await loginRequest(login, password)),
      signup: async (username, email, password) => save(await signupRequest(username, email, password)),
      logout: () => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setAdmin(null);
      },
    }),
    [admin, token, isLoading, save],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
