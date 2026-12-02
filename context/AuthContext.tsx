
"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
} from "react";

interface User {
  id: string;
  name: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  login: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Cached snapshot to prevent infinite rendering
let cachedRawUser: string | null = null;
let cachedUser: User | null = null;

function subscribe(callback: () => void) {
  window.addEventListener("auth-change", callback);

  return () => {
    window.removeEventListener("auth-change", callback);
  };
}

function getSnapshot(): User | null {
  const rawUser = localStorage.getItem("user");

  // Return the same object if storage hasn't changed
  if (rawUser === cachedRawUser) {
    return cachedUser;
  }

  cachedRawUser = rawUser;

  if (!rawUser) {
    cachedUser = null;
    return null;
  }

  try {
    cachedUser = JSON.parse(rawUser) as User;
  } catch {
    cachedUser = null;
  }

  return cachedUser;
}

function getServerSnapshot(): User | null {
  return null;
}

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  function login(token: string, userData: User) {
    localStorage.setItem("access_token", token);
    localStorage.setItem("user", JSON.stringify(userData));

    // Invalidate the cached snapshot
    cachedRawUser = null;
    cachedUser = null;

    window.dispatchEvent(new Event("auth-change"));
  }

  function logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");

    cachedRawUser = null;
    cachedUser = null;

    window.dispatchEvent(new Event("auth-change"));
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}