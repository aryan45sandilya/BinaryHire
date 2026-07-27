import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "../types";

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: string, department: string) => Promise<void>;
  updateSettings: (data: { name?: string; department?: string; password?: string; avatar?: string }) => Promise<void>;
  logout: () => void;
  apiFetch: (endpoint: string, options?: RequestInit) => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Persistent login on boot — validate token is still fresh
    const storedToken = localStorage.getItem("bh_token");
    const storedUser = localStorage.getItem("bh_user");

    if (storedToken && storedUser) {
      try {
        // Decode JWT payload to check expiry
        const payloadBase64 = storedToken.split(".")[1];
        const payload = JSON.parse(atob(payloadBase64));
        const now = Math.floor(Date.now() / 1000);

        if (payload.exp && payload.exp < now) {
          // Token expired — clear everything
          localStorage.removeItem("bh_token");
          localStorage.removeItem("bh_user");
          setLoading(false);
          return;
        }

        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch {
        // Corrupt token — clear it
        localStorage.removeItem("bh_token");
        localStorage.removeItem("bh_user");
      }
    }
    setLoading(false);
  }, []);

  const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
    // Always read token fresh from localStorage — avoids stale closure on register/login
    const currentToken = localStorage.getItem("bh_token") || token;

    const headers = {
      "Content-Type": "application/json",
      ...(currentToken ? { Authorization: `Bearer ${currentToken}` } : {}),
      ...(options.headers || {}),
    };

    const response = await fetch(endpoint, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `Request failed with status ${response.status}`);
    }

    return response.json();
  };

  const login = async (email: string, password: string) => {
    // Use direct fetch — no auth token needed, avoids stale token closure
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `Login failed`);
    }

    const data = await response.json();

    localStorage.removeItem("bh_token");
    localStorage.removeItem("bh_user");
    localStorage.setItem("bh_token", data.token);
    localStorage.setItem("bh_user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  };

  const register = async (name: string, email: string, password: string, role: string, department: string) => {
    // Use direct fetch for register — no auth token needed, avoids stale token closure
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role, department }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `Registration failed`);
    }

    const data = await response.json();

    localStorage.removeItem("bh_token");
    localStorage.removeItem("bh_user");
    localStorage.setItem("bh_token", data.token);
    localStorage.setItem("bh_user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  };

  const updateSettings = async (settingsData: { name?: string; department?: string; password?: string; avatar?: string }) => {
    const data = await apiFetch("/api/auth/settings", {
      method: "PUT",
      body: JSON.stringify(settingsData),
    });

    localStorage.setItem("bh_token", data.token);
    localStorage.setItem("bh_user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem("bh_token");
    localStorage.removeItem("bh_user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, updateSettings, logout, apiFetch }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
