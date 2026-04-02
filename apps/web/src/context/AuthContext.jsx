import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { apiBase, getStoredUser, setStoredUser, setToken as persistToken } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => localStorage.getItem("token") || "");
  const [user, setUser] = useState(() => getStoredUser());

  const setToken = useCallback((t) => {
    setTokenState(t || "");
    persistToken(t);
    if (!t) {
      setUser(null);
      setStoredUser(null);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await fetch(`${apiBase}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Login failed");
    }
    setTokenState(data.token);
    persistToken(data.token);
    setUser(data.user);
    setStoredUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (email, password) => {
    const res = await fetch(`${apiBase}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Registration failed");
    }
    setTokenState(data.token);
    persistToken(data.token);
    setUser(data.user);
    setStoredUser(data.user);
    return data;
  }, []);

  const logout = useCallback(() => {
    setTokenState("");
    persistToken(null);
    setUser(null);
    setStoredUser(null);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      login,
      register,
      logout,
      setToken,
    }),
    [token, user, login, register, logout, setToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
