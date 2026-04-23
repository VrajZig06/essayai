import * as React from "react";
import { authApi, tokenStore, userStore, type StoredUser } from "./api";

interface AuthCtx {
  user: StoredUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (u: StoredUser | null) => void;
}

const Ctx = React.createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = React.useState<StoredUser | null>(null);

  React.useEffect(() => {
    setUserState(userStore.get());
  }, []);

  const setUser = React.useCallback((u: StoredUser | null) => {
    if (u) userStore.set(u);
    else tokenStore.clear();
    setUserState(u);
  }, []);

  const login = React.useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login({ email, password });
      const token = res.access_token ?? res.token;
      if (!token || typeof token !== "string") {
        throw new Error("No token returned from server");
      }
      tokenStore.set(token);
      const u: StoredUser = res.user ?? { email };
      userStore.set(u);
      setUserState(u);
    },
    [],
  );

  const logout = React.useCallback(() => {
    tokenStore.clear();
    setUserState(null);
  }, []);

  const value = React.useMemo<AuthCtx>(
    () => ({ user, isAuthenticated: !!user, login, logout, setUser }),
    [user, login, logout, setUser],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}