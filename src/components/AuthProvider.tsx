"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface AuthUser {
  email: string;
  name?: string | null;
  image?: string | null;
  isOwner?: boolean;
  college?: string | null;
  rollNumber?: string | null;
  verificationStatus?: string;
}

interface AuthContextValue {
  data: { user: AuthUser } | null;
  status: "loading" | "authenticated" | "unauthenticated";
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  data: null,
  status: "loading",
  refresh: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<
    "loading" | "authenticated" | "unauthenticated"
  >("loading");

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (!res.ok) {
        setUser(null);
        setStatus("unauthenticated");
        return;
      }
      const json = await res.json();
      if (json?.user?.email) {
        setUser(json.user);
        setStatus("authenticated");
      } else {
        setUser(null);
        setStatus("unauthenticated");
      }
    } catch {
      setUser(null);
      setStatus("unauthenticated");
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((json) => {
        if (!active) return;
        if (json?.user?.email) {
          setUser(json.user);
          setStatus("authenticated");
        } else {
          setUser(null);
          setStatus("unauthenticated");
        }
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setStatus("unauthenticated");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;
    const sendHeartbeat = (seconds: number) => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/users/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ seconds }),
      }).catch(() => {});
    };
    sendHeartbeat(0);
    const interval = window.setInterval(() => sendHeartbeat(30), 30_000);
    return () => window.clearInterval(interval);
  }, [status]);

  return (
    <AuthContext.Provider
      value={{
        data: user ? { user } : null,
        status,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useSession() {
  return useContext(AuthContext);
}

export function signIn(
  provider = "google",
  options?: { callbackUrl?: string }
) {
  const callbackUrl = encodeURIComponent(options?.callbackUrl ?? "/campus");
  const target = new URL(
    `/api/auth/${encodeURIComponent(provider)}?callbackUrl=${callbackUrl}`,
    window.location.origin
  );
  window.location.assign(target.toString());
}

export async function signOut() {
  await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
  });
  const target = new URL("/login", window.location.origin);
  window.location.assign(target.toString());
}
