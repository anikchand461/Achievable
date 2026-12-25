import fs from "node:fs";
import path from "node:path";
import { HIT_PYQS, HitBranch, PyqPaper } from "@/data/makaut";
import { isSupabaseConfigured, supabaseRest } from "./supabase";

interface DbPyqRow {
  id: string;
  code: string;
  subject: string;
  branch: HitBranch | "Common";
  semester: number;
  years: string;
  url: string;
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
  if (isSupabaseConfigured) {
    const rows = await supabaseRest<DbPyqRow[]>("achievable_pyqs", {
      query: "order=semester.asc",
    });
    if (rows.length === 0) {
      // Seed Supabase on first run
      await insertPyqs(HIT_PYQS);
      return HIT_PYQS;
    }
    return rows.map(mapRow);
  }
  return readLocalPyqs();
}

export async function insertPyqs(items: PyqPaper[]): Promise<void> {
  if (items.length === 0) return;

  if (isSupabaseConfigured) {
    await supabaseRest("achievable_pyqs", {
      method: "POST",
      prefer: "resolution=ignore-duplicates",
      body: items.map((p) => ({
        id: p.id,
        code: p.code,
        subject: p.subject,
        branch: p.branch,
        semester: p.semester,
        years: p.years,
        url: p.url,
        resource_slug: p.resourceSlug ?? null,
        updated_at: p.updatedAt,
      })),
    });
    return;
  }

  const existing = readLocalPyqs();
  const next = [...items, ...existing];
  fs.writeFileSync(PYQ_DB_PATH, JSON.stringify(next, null, 2), "utf-8");
}
