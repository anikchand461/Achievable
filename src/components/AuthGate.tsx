"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "@/components/AuthProvider";

/**
 * Client-side defense-in-depth gate ensuring no route outside /login
 * renders or remains accessible without an authenticated session.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { status } = useSession();
  const isPublicPage =
    pathname === "/" ||
    pathname === "/explore" ||
    pathname === "/paths" ||
    pathname.startsWith("/r/") ||
    pathname.startsWith("/s/") ||
    pathname === "/login" ||
    pathname === "/download" ||
    pathname === "/cheatsheets" ||
    pathname === "/research" ||
    pathname === "/sgpa" ||
    pathname === "/library" ||
    pathname === "/fun";

  useEffect(() => {
    if (isPublicPage || status !== "unauthenticated") return;
    const nextPath = `${window.location.pathname}${window.location.search}`;
    const loginUrl = new URL("/login", window.location.origin);
    if (nextPath && nextPath !== "/login") {
      loginUrl.searchParams.set("next", nextPath);
    }
    window.location.replace(loginUrl.toString());
  }, [isPublicPage, status]);

  if (isPublicPage) {
    return <>{children}</>;
  }

  if (status !== "authenticated") {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center text-sm text-muted-foreground">
        {status === "unauthenticated"
          ? "Redirecting to sign in..."
          : "Verifying session..."}
      </div>
    );
  }

  return <>{children}</>;
}
