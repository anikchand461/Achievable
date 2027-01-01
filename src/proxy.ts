import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getBackendUrl } from "@/lib/backend";

const SESSION_COOKIE_NAME = "campushive_session";
const backendUrl = getBackendUrl();

const OWNER_ONLY_PATHS = ["/student-deals", "/programs"];

interface CachedSession {
  email: string;
  isOwner: boolean;
  expiresAt: number;
}

// Match the 7-day session cookie lifetime so verified sessions stay cached
// until the user logs out (or the cookie expires / worker restarts).
const SESSION_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const sessionCache = new Map<string, CachedSession>();

function getCachedSession(token: string): CachedSession | null {
  const entry = sessionCache.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    sessionCache.delete(token);
    return null;
  }
  return entry;
}

function setCachedSession(token: string, email: string, isOwner: boolean) {
  if (sessionCache.size > 500) {
    sessionCache.clear();
  }
  sessionCache.set(token, {
    email,
    isOwner,
    expiresAt: Date.now() + SESSION_CACHE_TTL_MS,
  });
}

const PUBLIC_PATHS = new Set([
  "/",
  "/login",
  "/favicon.ico",
  "/icon.png",
  "/apple-icon.png",
  "/robots.txt",
  "/opengraph-image",
  "/search-api",
]);

const PUBLIC_API_PREFIXES = ["/api/auth/", "/api/health", "/api/submissions/public/"];

function isPublicApi(pathname: string, method: string) {
  if (pathname === "/api/reviews" && method === "GET") {
    return true;
  }
  return PUBLIC_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix)
  );
}

function isPublicPath(pathname: string) {
  return (
    PUBLIC_PATHS.has(pathname) ||
    pathname === "/download" ||
    pathname.startsWith("/download/") ||
    pathname.startsWith("/.well-known/") ||
    pathname.startsWith("/r/")
  );
}

function redirectToLogin(request: NextRequest, clearCookie = false) {
  const loginUrl = new URL("/login", request.url);
  const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  if (nextPath && nextPath !== "/login") {
    loginUrl.searchParams.set("next", nextPath);
  }
  const response = NextResponse.redirect(loginUrl);
  if (clearCookie) {
    response.cookies.delete(SESSION_COOKIE_NAME);
  }
  return response;
}

function unauthorizedApiResponse(clearCookie = false) {
  const response = NextResponse.json(
    { error: "Please sign in with Google first." },
    { status: 401 }
  );
  if (clearCookie) {
    response.cookies.delete(SESSION_COOKIE_NAME);
  }
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  if (pathname === "/api/auth/logout") {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      sessionCache.delete(token);
    }
    return NextResponse.next();
  }

  if (isPublicPath(pathname) || (isApi && isPublicApi(pathname, request.method))) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    return isApi ? unauthorizedApiResponse() : redirectToLogin(request);
  }

  const cached = getCachedSession(sessionCookie);
  if (cached) {
    if (
      OWNER_ONLY_PATHS.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
      ) &&
      !cached.isOwner
    ) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  try {
    const res = await fetch(`${backendUrl}/api/auth/me`, {
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) {
      sessionCache.delete(sessionCookie);
      return isApi
        ? unauthorizedApiResponse(true)
        : redirectToLogin(request, true);
    }
    const data = await res.json();
    if (!data?.user?.email) {
      sessionCache.delete(sessionCookie);
      return isApi
        ? unauthorizedApiResponse(true)
        : redirectToLogin(request, true);
    }
    setCachedSession(sessionCookie, data.user.email, Boolean(data.user.isOwner));
    if (
      OWNER_ONLY_PATHS.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
      ) &&
      !data.user.isOwner
    ) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  } catch {
    return isApi ? unauthorizedApiResponse() : redirectToLogin(request);
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)",
  ],
};
