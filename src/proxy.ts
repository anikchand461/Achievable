import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getBackendUrl } from "@/lib/backend";

const SESSION_COOKIE_NAME = "campushive_session";
const backendUrl = getBackendUrl();

const OWNER_ONLY_PATHS = ["/student-deals", "/programs"];

const PUBLIC_PATHS = new Set([
  "/",
  "/explore",
  "/paths",
  "/login",
  "/cheatsheets",
  "/research",
  "/sgpa",
  "/library",
  "/fun",
  "/favicon.ico",
  "/icon.png",
  "/apple-icon.png",
  "/robots.txt",
  "/opengraph-image",
]);

const PUBLIC_API_PREFIXES = ["/api/auth/", "/api/health", "/api/library"];

function isPublicApi(pathname: string) {
  return PUBLIC_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix)
  );
}

function isPublicPath(pathname: string) {
  return (
    PUBLIC_PATHS.has(pathname) ||
    pathname === "/download" ||
    pathname.startsWith("/download/") ||
    pathname.startsWith("/r/") ||
    pathname.startsWith("/s/")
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

  if (isPublicPath(pathname) || (isApi && isPublicApi(pathname))) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    return isApi ? unauthorizedApiResponse() : redirectToLogin(request);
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
      return isApi
        ? unauthorizedApiResponse(true)
        : redirectToLogin(request, true);
    }
    const data = await res.json();
    if (!data?.user?.email) {
      return isApi
        ? unauthorizedApiResponse(true)
        : redirectToLogin(request, true);
    }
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
