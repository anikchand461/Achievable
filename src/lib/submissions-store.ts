import fs from "node:fs";
import path from "node:path";
import { isSupabaseConfigured, supabaseRest } from "./supabase";

export type SubmissionStatus = "pending" | "approved" | "rejected";

export interface StoredSubmission {
  id: string;
  title: string;
  url: string;
  shelf: string;
  type: string;
  pricing: string;
  note: string;
  status: SubmissionStatus;
  createdAt: string;
}

interface DbSubmissionRow {
  id: string;
  title: string;
  url: string;
  shelf: string;
  type: string;
  pricing: string;
  note: string;
  status: SubmissionStatus;
  created_at: string;
}

function mapRow(row: DbSubmissionRow): StoredSubmission {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    shelf: row.shelf,
    type: row.type,
    pricing: row.pricing,
    note: row.note,
    status: row.status,
    createdAt: row.created_at,
  };
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DATA_DIR, "submissions.json");

function ensureDb(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, "[]", "utf-8");
  }
}

function readLocalSubmissions(): StoredSubmission[] {
  try {
    ensureDb();
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function readSubmissions(): Promise<StoredSubmission[]> {
  if (isSupabaseConfigured) {
    const rows = await supabaseRest<DbSubmissionRow[]>(
      "achievable_submissions",
      { query: "order=created_at.desc" }
    );
    return rows.map(mapRow);
  }
  return readLocalSubmissions();
}

export async function createSubmission(
  input: Omit<StoredSubmission, "id" | "status" | "createdAt">
): Promise<StoredSubmission> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const createdAt = new Date().toISOString().slice(0, 10);

  if (isSupabaseConfigured) {
    const rows = await supabaseRest<DbSubmissionRow[]>(
      "achievable_submissions",
      {
        method: "POST",
        prefer: "return=representation",
        body: {
          id,
          title: input.title,
          url: input.url,
          shelf: input.shelf,
          type: input.type,
          pricing: input.pricing,
          note: input.note,
          status: "pending",
          created_at: createdAt,
        },
      }
    );
    return mapRow(rows[0]);
  }

  ensureDb();
  const list = readLocalSubmissions();
  const entry: StoredSubmission = {
    ...input,
    id,
    status: "pending",
    createdAt,
  };
  list.unshift(entry);
  fs.writeFileSync(DB_PATH, JSON.stringify(list, null, 2), "utf-8");
  return entry;
}

export async function updateSubmissionStatus(
  id: string,
  status: SubmissionStatus
): Promise<StoredSubmission | null> {
  if (isSupabaseConfigured) {
    const rows = await supabaseRest<DbSubmissionRow[]>(
      "achievable_submissions",
      {
        method: "PATCH",
        query: `id=eq.${encodeURIComponent(id)}`,
        prefer: "return=representation",
        body: { status },
      }
    );
    return rows[0] ? mapRow(rows[0]) : null;
  }

  ensureDb();
  const list = readLocalSubmissions();
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], status };
  fs.writeFileSync(DB_PATH, JSON.stringify(list, null, 2), "utf-8");
  return list[idx];
}
