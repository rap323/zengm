"use client";

import { useEffect, useState, useCallback } from "react";
import type { UserProfile } from "@/types/auth";

interface AuthState {
  user: UserProfile | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: null,
    isLoading: true,
    isAuthenticated: false,
  });

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const userJson = localStorage.getItem("user");

    if (token && userJson) {
      try {
        const user = JSON.parse(userJson) as UserProfile;
        setState({
          user,
          accessToken: token,
          isLoading: false,
          isAuthenticated: true,
        });
      } catch {
        setState({ user: null, accessToken: null, isLoading: false, isAuthenticated: false });
      }
    } else {
      setState({ user: null, accessToken: null, isLoading: false, isAuthenticated: false });
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    setState({ user: null, accessToken: null, isLoading: false, isAuthenticated: false });
    window.location.href = "/login";
  }, []);

  const refreshToken = useCallback(async (): Promise<string | null> => {
    const token = localStorage.getItem("refreshToken");
    if (!token) return null;

    try {
      const res = await fetch("/api/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: token }),
      });

      if (!res.ok) {
        logout();
        return null;
      }

      const data = await res.json();
      localStorage.setItem("accessToken", data.tokens.accessToken);
      localStorage.setItem("refreshToken", data.tokens.refreshToken);

      setState((prev) => ({
        ...prev,
        accessToken: data.tokens.accessToken,
      }));

      return data.tokens.accessToken;
    } catch {
      logout();
      return null;
    }
  }, [logout]);

  /** Fetch wrapper that auto-attaches auth and handles token refresh */
  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}): Promise<Response> => {
      const token = state.accessToken || localStorage.getItem("accessToken");

      const res = await fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        const newToken = await refreshToken();
        if (newToken) {
          return fetch(url, {
            ...options,
            headers: {
              ...options.headers,
              Authorization: `Bearer ${newToken}`,
            },
          });
        }
      }

      return res;
    },
    [state.accessToken, refreshToken],
  );

  return {
    ...state,
    logout,
    refreshToken,
    authFetch,
  };
}
