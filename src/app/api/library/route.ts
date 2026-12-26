import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl } from "@/lib/backend";

const backendUrl = getBackendUrl();

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") || "algorithms";
  try {
    const res = await fetch(
      `${backendUrl}/api/library?q=${encodeURIComponent(q)}`,
      { cache: "no-store", signal: AbortSignal.timeout(15000) }
    );
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { query: q, books: [], error: "Library service waking up, try again." },
      { status: 502 }
    );
  }
}
