import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { setAccessToken, clearAccessToken } from "../api/tokenStore";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const refresh = await api.post("/auth/refresh");
        setAccessToken(refresh.data.accessToken);
        setUser(refresh.data.user);
      } catch (_error) {
        clearAccessToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      async register(payload) {
        const res = await api.post("/auth/register", payload);
        setAccessToken(res.data.accessToken);
        setUser(res.data.user);
      },
      async login(payload) {
        const res = await api.post("/auth/login", payload);
        setAccessToken(res.data.accessToken);
        setUser(res.data.user);
      },
      async logout() {
        await api.post("/auth/logout");
        clearAccessToken();
        setUser(null);
      },
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
