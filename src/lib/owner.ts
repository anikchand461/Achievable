import { cookies } from "next/headers";

const backendUrl = (process.env.BACKEND_URL ?? "http://127.0.0.1:8000").replace(
  /\/$/,
  ""
);

export interface ServerAuthUser {
  email?: string;
  name?: string | null;
  image?: string | null;
  isOwner?: boolean;
}

/**
 * Fetches the current signed-in user from the FastAPI backend using incoming cookies.
 */
export async function getServerAuthUser(): Promise<ServerAuthUser | null> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join("; ");

    if (!cookieHeader) return null;

    const res = await fetch(`${backendUrl}/api/auth/me`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user ?? null;
  } catch {
    return null;
  }
}
