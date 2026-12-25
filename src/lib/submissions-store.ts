import fs from "node:fs";
import path from "node:path";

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

export function readSubmissions(): StoredSubmission[] {
  try {
    ensureDb();
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function createSubmission(
  input: Omit<StoredSubmission, "id" | "status" | "createdAt">
): StoredSubmission {
  ensureDb();
  const list = readSubmissions();
  const entry: StoredSubmission = {
    ...input,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    status: "pending",
    createdAt: new Date().toISOString().slice(0, 10),
  };
  list.unshift(entry);
  fs.writeFileSync(DB_PATH, JSON.stringify(list, null, 2), "utf-8");
  return entry;
}

export function updateSubmissionStatus(
  id: string,
  status: SubmissionStatus
): StoredSubmission | null {
  ensureDb();
  const list = readSubmissions();
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], status };
  fs.writeFileSync(DB_PATH, JSON.stringify(list, null, 2), "utf-8");
  return list[idx];
}
