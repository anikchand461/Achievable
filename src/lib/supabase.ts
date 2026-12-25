const SUPABASE_URL =
  process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

export async function supabaseRest<T>(
  table: string,
  options: {
    method?: "GET" | "POST" | "PATCH";
    query?: string;
    body?: unknown;
    prefer?: string;
  } = {}
): Promise<T> {
  const { method = "GET", query = "", body, prefer } = options;
  const url = `${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${table}${
    query ? `?${query}` : ""
  }`;

  const headers: Record<string, string> = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
  };
  if (prefer) {
    headers.Prefer = prefer;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase REST error (${res.status}): ${text}`);
  }

  if (res.status === 204) return [] as unknown as T;
  return (await res.json()) as T;
}
