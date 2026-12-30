import fs from "node:fs";
import path from "node:path";
import { HIT_PYQS, HitBranch, PyqPaper } from "@/data/makaut";
import { ensureNeonSchema, getSql, isNeonConfigured } from "./neon";

interface DbPyqRow {
  id: string;
  code: string;
  subject: string;
  branch: HitBranch | "Common";
  semester: number;
  years: string;
  url: string;
  college: string | null;
  resource_slug: string | null;
  updated_at: string;
}

function mapRow(row: DbPyqRow): PyqPaper {
  return {
    id: row.id,
    code: row.code,
    subject: row.subject,
    branch: row.branch,
    semester: row.semester,
    years: row.years,
    url: row.url,
    college: row.college ?? undefined,
    resourceSlug: row.resource_slug ?? undefined,
    updatedAt: row.updated_at,
  };
}

const DATA_DIR = path.join(process.cwd(), ".data");
const PYQ_DB_PATH = path.join(DATA_DIR, "pyqs.json");

function readLocalPyqs(): PyqPaper[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PYQ_DB_PATH)) {
    fs.writeFileSync(PYQ_DB_PATH, JSON.stringify(HIT_PYQS, null, 2), "utf-8");
    return HIT_PYQS;
  }
  try {
    const raw = fs.readFileSync(PYQ_DB_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : HIT_PYQS;
  } catch {
    return HIT_PYQS;
  }
}

export async function readPyqs(): Promise<PyqPaper[]> {
  if (isNeonConfigured) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = (await sql`
      select * from achievable_pyqs order by semester asc, code asc
    `) as DbPyqRow[];
    if (rows.length === 0) {
      await insertPyqs(HIT_PYQS);
      return HIT_PYQS;
    }
    return rows.map(mapRow);
  }
  return readLocalPyqs();
}

export async function insertPyqs(items: PyqPaper[]): Promise<void> {
  if (items.length === 0) return;

  if (isNeonConfigured) {
    await ensureNeonSchema();
    const sql = getSql();
    for (const p of items) {
      await sql`
        insert into achievable_pyqs (id, code, subject, branch, semester, years, url, college, resource_slug, updated_at)
        values (${p.id}, ${p.code}, ${p.subject}, ${p.branch}, ${p.semester}, ${p.years}, ${p.url}, ${p.college ?? null}, ${p.resourceSlug ?? null}, ${p.updatedAt})
        on conflict (id) do nothing
      `;
    }
    return;
  }

  const existing = readLocalPyqs();
  const next = [...items, ...existing];
  fs.writeFileSync(PYQ_DB_PATH, JSON.stringify(next, null, 2), "utf-8");
}
