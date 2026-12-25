import { NextResponse } from "next/server";
import { PyqPaper } from "@/data/makaut";
import { insertPyqs, readPyqs } from "@/lib/pyqs-store";

const HIT_SOURCE_PAGES = [
  { url: "https://hitcse.in/2025-26/", years: "2025 – 2026" },
  { url: "https://hitcse.in/2024-25/", years: "2024 – 2025" },
  { url: "https://hitcse.in/2023-24/", years: "2023 – 2024" },
];

function inferSemester(filename: string): number {
  const m = filename.match(
    /(?:sem|semester)[^0-9]*([1-8])|([1-8])(?:st|nd|rd|th)[^a-z]*sem|30[1-9]|40[1-9]|50[1-9]|60[1-9]|70[1-9]|80[1-9]/i
  );
  if (!m) return 5;
  if (m[1]) return Number(m[1]);
  if (m[2]) return Number(m[2]);
  const digit = filename.match(/([3-8])0[1-9]/);
  return digit ? Number(digit[1]) : 5;
}

export async function GET() {
  const papers = await readPyqs();
  return NextResponse.json({
    papers,
    lastSyncedAt: new Date().toISOString(),
  });
}

// POST /api/pyqs — add a new PYQ link or sync directly from hitcse.in
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const papers = await readPyqs();

    if (body.action === "sync") {
      const existingUrls = new Set(papers.map((p) => p.url));
      const discovered: PyqPaper[] = [];
      let reachable = false;

      for (const source of HIT_SOURCE_PAGES) {
        try {
          const res = await fetch(source.url, {
            signal: AbortSignal.timeout(6000),
          });
          if (!res.ok) continue;
          reachable = true;
          const html = await res.text();
          const matches = html.matchAll(
            /href="(https:\/\/hitcse\.in\/wp-content\/uploads\/[^"]+\.pdf)"/gi
          );
          for (const match of matches) {
            const pdfUrl = match[1];
            if (existingUrls.has(pdfUrl) || /m\.?tech/i.test(pdfUrl)) continue;
            existingUrls.add(pdfUrl);
            const filename = decodeURIComponent(
              pdfUrl.split("/").pop() ?? "HIT-PYQ.pdf"
            );
            const cleanName = filename
              .replace(/\.pdf$/i, "")
              .replace(/[-_]+/g, " ");
            const sem = inferSemester(filename);
            discovered.push({
              id: `hit-sync-${Date.now()}-${discovered.length}`,
              code: `HIT-SEM${sem}`,
              subject: `${cleanName} (${source.years})`,
              branch: /ece/i.test(filename) ? "ECE" : "CSE",
              semester: sem,
              years: source.years,
              url: pdfUrl,
              updatedAt: new Date().toISOString().slice(0, 10),
            });
          }
        } catch {
          // continue checking remaining year pages
        }
      }

      if (discovered.length > 0) {
        await insertPyqs(discovered);
      }

      const next = discovered.length > 0 ? [...discovered, ...papers] : papers;
      return NextResponse.json({
        synced: true,
        hitReachable: reachable,
        added: discovered.length,
        count: next.length,
        papers: next,
        checkedAt: new Date().toISOString(),
      });
    }

    const code = String(body.code ?? "").trim();
    const subject = String(body.subject ?? "").trim();
    const url = String(body.url ?? "").trim();
    const branch = (body.branch ?? "CSE") as PyqPaper["branch"];
    const semester = Number(body.semester ?? 1);
    const years = String(body.years ?? "2025").trim();

    if (!code || !subject || !url) {
      return NextResponse.json(
        { error: "Subject code, name, and URL are required." },
        { status: 400 }
      );
    }

    const entry: PyqPaper = {
      id: `${Date.now()}`,
      code,
      subject,
      branch,
      semester,
      years,
      url,
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    await insertPyqs([entry]);

    return NextResponse.json({ paper: entry }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
