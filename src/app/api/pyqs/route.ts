import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, isOwnerEmail } from "@/lib/auth";
import { PyqPaper } from "@/data/makaut";
import { insertPyqs, readPyqs } from "@/lib/pyqs-store";

const HIT_SOURCE_PAGES = [
  { url: "https://hitcse.in/2025-26/", years: "2025 – 2026" },
  { url: "https://hitcse.in/2024-25/", years: "2024 – 2025" },
  { url: "https://hitcse.in/2023-24/", years: "2023 – 2024" },
];

function inferBranchFromText(text: string): PyqPaper["branch"] {
  if (/\bece\b|\bec\d{3}/i.test(text)) return "ECE";
  if (/\bee\b|\bee\d{3}/i.test(text)) return "EE";
  if (/\bme\b|\bme\d{3}/i.test(text)) return "ME";
  if (/\bce\b|\bce\d{3}/i.test(text)) return "CE";
  if (/\bche\b|\bche\d{3}/i.test(text)) return "CHE";
  if (/\bit\b|\bit\d{3}/i.test(text)) return "IT";
  if (/\baiml\b/i.test(text)) return "AIML";
  if (/\bcse\b|\bcs\d{3}/i.test(text)) return "CSE";
  return "Common";
}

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
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isOwnerEmail(session.user.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const papers = await readPyqs();

    if (body.action === "sync") {
      const existingUrls = new Set(papers.map((p) => p.url));
      const discovered: PyqPaper[] = [];
      let reachable = false;

      const pageResults = await Promise.all(
        HIT_SOURCE_PAGES.map(async (source) => {
          try {
            const res = await fetch(source.url, {
              signal: AbortSignal.timeout(6000),
            });
            if (!res.ok) return { source, html: null };
            return { source, html: await res.text() };
          } catch {
            return { source, html: null };
          }
        })
      );

      for (const { source, html } of pageResults) {
        if (!html) continue;
        reachable = true;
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
      }

      // Also check makaut.com B.Tech pages for new B.Tech PYQ links
      const makautBtechPages: { branch: PyqPaper["branch"]; url: string }[] = [
        { branch: "Common", url: "https://www.makaut.com/" },
        { branch: "CSE", url: "https://www.makaut.com/btech-cse-question-papers.html" },
        { branch: "IT", url: "https://www.makaut.com/btech-it-question-papers.html" },
        { branch: "ME", url: "https://www.makaut.com/btech-me-question-papers.html" },
        { branch: "CE", url: "https://www.makaut.com/btech-ce-question-papers.html" },
        { branch: "ECE", url: "https://www.makaut.com/btech-e-all-question-papers.html" },
        { branch: "CHE", url: "https://www.makaut.com/btech-che-question-papers.html" },
      ];

      await Promise.all(
        makautBtechPages.map(async (page) => {
          try {
            const makautRes = await fetch(page.url, {
              signal: AbortSignal.timeout(6000),
            });
            if (!makautRes.ok) return;
            const makautHtml = await makautRes.text();
            const makautMatches = makautHtml.matchAll(
              /href="(https:\/\/www\.makaut\.com\/papers\/(btech-[^"]+)\.html)"/gi
            );
            for (const match of makautMatches) {
              const slug = match[2];
              const pdfUrl = `https://www.makaut.com/papers/${slug}.pdf`;
              if (existingUrls.has(pdfUrl)) continue;
              const semMatch = slug.match(/^btech-(?:([a-z0-9-]+?)-)?([1-8])-sem-(.+)$/i);
              if (!semMatch) continue;
              existingUrls.add(pdfUrl);
              const branchPrefix = semMatch[1] ?? "";
              const sem = Number(semMatch[2]);
              let rest = semMatch[3];
              const yrMatch = rest.match(/-((?:19|20)\d{2})$/);
              const yr = yrMatch ? yrMatch[1] : "2025";
              if (yrMatch) rest = rest.slice(0, yrMatch.index);

              let code = `BTECH-S${sem}`;
              const codeMatch = rest.match(
                /-((?:bs|es|hm|hu|pc|pe|oe|pcc|pec|oec|bsc|esc|hsmc|mc|proj)?-?[a-z]{1,5}-?\d{3}[a-z]?)(?:-part-\d+)?$/i
              );
              if (codeMatch) {
                code = codeMatch[1].toUpperCase();
                rest = rest.slice(0, codeMatch.index);
              }
              const cleanName = rest
                .replace(/-part-\d+$/i, "")
                .replace(/-/g, " ")
                .replace(/\b\w/g, (c) => c.toUpperCase());

              let inferredBranch: PyqPaper["branch"] =
                !branchPrefix || sem <= 2 ? "Common" : page.branch;
              if (page.branch === "ECE" && /-(?:ee|es-?ee|pc-?ee|pe-?ee|oe-?ee)\d/i.test(slug)) {
                inferredBranch = "EE";
              }
              discovered.push({
                id: `makaut-${slug}`,
                code,
                subject: cleanName,
                branch: inferredBranch,
                semester: sem,
                years: yr,
                url: pdfUrl,
                updatedAt: new Date().toISOString().slice(0, 10),
                scope: "makaut",
              });
            }
          } catch {
            // ignore individual makaut.com page timeout
          }
        })
      );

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
    const college = String(body.college ?? "").trim().slice(0, 120) || undefined;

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
      college,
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
