"use client";

// src/lib/auth.tsx
// Session context: restores the session from the refresh cookie on load,
// exposes the signed-in user and protects dashboard routes by role.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { onSessionChange, refreshSession, type SessionUser } from "@/lib/api";
import { authApi } from "@/lib/api/endpoints";
import type { Role } from "@/lib/api/types";
import { Spinner } from "@/components/ui/Spinner";

type Status = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  user: SessionUser | null;
  status: Status;
  logout: () => Promise<void>;
  /** Merge profile changes (name, avatar) into the session user. */
  updateUser: (patch: Partial<SessionUser>) => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  status: "loading",
  logout: async () => {},
  updateUser: () => {},
});

/** Where each role lands after login. */
export function homeFor(role: Role): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "volunteer") return "/dashboard/volunteer";
  return "/dashboard/student";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    const off = onSessionChange((session) => {
      setUser(session?.user ?? null);
      setStatus(session ? "authenticated" : "unauthenticated");
    });
    // Restore the session from the httpOnly refresh cookie.
    void refreshSession().then((session) => {
      if (!session) setStatus("unauthenticated");
    });
    return off;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
  }, []);

  const updateUser = useCallback((patch: Partial<SessionUser>) => {
    setUser((u) => (u ? { ...u, ...patch } : u));
  }, []);

  const value = useMemo(() => ({ user, status, logout, updateUser }), [user, status, logout, updateUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/**
 * Client-side route guard. Unauthenticated users go to /login (and come back
 * afterwards); users with the wrong role go to their own dashboard.
 */
export function RequireAuth({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const allowed = !!user && (!roles || roles.includes(user.role));

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    } else if (status === "authenticated" && user && !allowed) {
      router.replace(homeFor(user.role));
    }
  }, [status, user, allowed, router, pathname]);

  if (status !== "authenticated" || !allowed) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-live="polite">
        <Spinner label="Checking your session" />
      </div>
    );
  }
  return <>{children}</>;
}

/** Only allow same-site relative paths as a post-login redirect target. */
export function safeNext(next: string | null): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}
