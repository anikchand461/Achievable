import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "campushive_session";
const backendUrl = (process.env.BACKEND_URL ?? "http://127.0.0.1:8000").replace(
  /\/$/,
  ""
);

const PUBLIC_PATHS = new Set([
  "/login",
  "/favicon.ico",
  "/robots.txt",
  "/sitemap.xml",
  "/opengraph-image",
]);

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

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    PUBLIC_PATHS.has(pathname) ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/")
  ) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    return redirectToLogin(request);
  }

  try {
    const res = await fetch(`${backendUrl}/api/auth/me`, {
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}`,
      },
      cache: "no-store",
    });
    if (!res.ok) {
      return redirectToLogin(request, true);
    }
    const data = await res.json();
    if (!data?.user?.email) {
      return redirectToLogin(request, true);
    }
    if (
      (pathname === "/student-deals" || pathname.startsWith("/student-deals/")) &&
      !data.user.isOwner
    ) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  } catch {
    return redirectToLogin(request);
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)",
  ],
};
