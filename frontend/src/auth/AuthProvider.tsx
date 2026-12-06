import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  api,
  getToken,
  setToken,
  setUnauthorizedHandler,
} from "../api/client.ts";
import type { User } from "../api/types.ts";
import { AuthContext, type RegisterData } from "./AuthContext.ts";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => getToken() !== null);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Restore the session from a saved token
  useEffect(() => {
    if (!getToken()) return;
    let cancelled = false;
    api<User>("/auth/me")
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        if (!cancelled) logout();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [logout]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { access_token } = await api<{ access_token: string }>(
        "/auth/login",
        {
          method: "POST",
          body: { email, password },
        },
      );
      setToken(access_token);
      try {
        setUser(await api<User>("/auth/me"));
      } catch (error) {
        logout();
        throw error;
      }
    },
    [logout],
  );

  const register = useCallback(
    async (data: RegisterData) => {
      await api<User>("/auth/register", { method: "POST", body: data });
      await login(data.email, data.password);
    },
    [login],
  );

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
