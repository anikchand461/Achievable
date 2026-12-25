import fs from "node:fs";
import path from "node:path";
import { isSupabaseConfigured, supabaseRest } from "./supabase";

export type VerificationStatus = "unverified" | "verified" | "blocked";
export type HitProgramType = "B.Tech (MAKAUT)" | "M.Tech" | "MCA / BCA";

export interface TrackedUser {
  id: string;
  email: string;
  name: string;
  image?: string;
  college?: string;
  university?: string;
  programType?: HitProgramType;
  branch?: string;
  rollNumber?: string;
  verificationStatus: VerificationStatus;
  loginCount: number;
  firstLoginAt: string;
  lastLoginAt: string;
}

interface DbUserRow {
  id: string;
  email: string;
  name: string;
  image: string | null;
  college: string | null;
  university?: string | null;
  program_type: HitProgramType | null;
  branch: string | null;
  roll_number: string | null;
  verification_status: VerificationStatus;
  login_count: number;
  first_login_at: string;
  last_login_at: string;
}

function mapRow(row: DbUserRow): TrackedUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    image: row.image ?? undefined,
    college: row.college ?? undefined,
    university: row.university ?? undefined,
    programType: row.program_type ?? undefined,
    branch: row.branch ?? undefined,
    rollNumber: row.roll_number ?? undefined,
    verificationStatus: row.verification_status ?? "unverified",
    loginCount: row.login_count ?? 1,
    firstLoginAt: row.first_login_at,
    lastLoginAt: row.last_login_at,
  };
}

const DATA_DIR = path.join(process.cwd(), ".data");
const USERS_DB_PATH = path.join(DATA_DIR, "users.json");

function ensureUsersDb(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(USERS_DB_PATH)) {
    fs.writeFileSync(USERS_DB_PATH, "[]", "utf-8");
  }
}

function readLocalUsers(): TrackedUser[] {
  try {
    ensureUsersDb();
    const raw = fs.readFileSync(USERS_DB_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((u) => ({
      ...u,
      verificationStatus: u.verificationStatus ?? "unverified",
    }));
  } catch {
    return [];
  }
}

export async function readTrackedUsers(): Promise<TrackedUser[]> {
  if (isSupabaseConfigured) {
    const rows = await supabaseRest<DbUserRow[]>("achievable_users", {
      query: "order=last_login_at.desc",
    });
    return rows.map(mapRow);
  }
  return readLocalUsers();
}

export async function getUserByEmail(
  email: string
): Promise<TrackedUser | undefined> {
  if (isSupabaseConfigured) {
    const rows = await supabaseRest<DbUserRow[]>("achievable_users", {
      query: `email=eq.${encodeURIComponent(email.toLowerCase())}&limit=1`,
    });
    return rows[0] ? mapRow(rows[0]) : undefined;
  }
  return readLocalUsers().find(
    (u) => u.email.toLowerCase() === email.toLowerCase()
  );
}

export async function recordUserLogin(input: {
  email: string;
  name?: string | null;
  image?: string | null;
}): Promise<TrackedUser> {
  const now = new Date().toISOString();
  const emailLower = input.email.toLowerCase();

  if (isSupabaseConfigured) {
    const existing = await getUserByEmail(emailLower);
    if (existing) {
      const updated = await supabaseRest<DbUserRow[]>("achievable_users", {
        method: "PATCH",
        query: `id=eq.${encodeURIComponent(existing.id)}`,
        prefer: "return=representation",
        body: {
          name: input.name || existing.name,
          image: input.image || existing.image || null,
          login_count: existing.loginCount + 1,
          last_login_at: now,
        },
      });
      return mapRow(updated[0]);
    }

    const created = await supabaseRest<DbUserRow[]>("achievable_users", {
      method: "POST",
      prefer: "return=representation",
      body: {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        email: emailLower,
        name: input.name || emailLower.split("@")[0],
        image: input.image || null,
        verification_status: "unverified",
        login_count: 1,
        first_login_at: now,
        last_login_at: now,
      },
    });
    return mapRow(created[0]);
  }

  ensureUsersDb();
  const users = readLocalUsers();
  const idx = users.findIndex((u) => u.email.toLowerCase() === emailLower);

  if (idx !== -1) {
    users[idx] = {
      ...users[idx],
      name: input.name || users[idx].name,
      image: input.image || users[idx].image,
      loginCount: users[idx].loginCount + 1,
      lastLoginAt: now,
    };
    fs.writeFileSync(USERS_DB_PATH, JSON.stringify(users, null, 2), "utf-8");
    return users[idx];
  }

  const created: TrackedUser = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    email: emailLower,
    name: input.name || emailLower.split("@")[0],
    image: input.image || undefined,
    verificationStatus: "unverified",
    loginCount: 1,
    firstLoginAt: now,
    lastLoginAt: now,
  };

  users.unshift(created);
  fs.writeFileSync(USERS_DB_PATH, JSON.stringify(users, null, 2), "utf-8");
  return created;
}

export function validateHitRollNumber(
  programType: HitProgramType,
  rollNumber: string
): { valid: boolean; normalized: string; error?: string } {
  const normalized = rollNumber.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, normalized, error: "Roll number is required." };
  }

  if (programType === "B.Tech (MAKAUT)") {
    const isMakaut11 = /^103\d{8}$/.test(normalized);
    const isHitAuton = /^\d{2}\/[A-Z]{2,6}\/\d{2,4}$/.test(normalized);
    if (!isMakaut11 && !isHitAuton) {
      return {
        valid: false,
        normalized,
        error:
          "Enter a valid 11-digit MAKAUT roll starting with 103 (e.g. 10300123045) or HIT format (e.g. 23/CSE/045).",
      };
    }
    return { valid: true, normalized };
  }

  if (!/^(103\d{8}|[A-Z0-9/-]{6,16})$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: "Enter a valid university roll number (6–16 characters).",
    };
  }

  return { valid: true, normalized };
}

export async function verifyHitStudent(input: {
  email: string;
  programType: HitProgramType;
  branch: string;
  rollNumber: string;
}): Promise<{ ok: boolean; user?: TrackedUser; error?: string }> {
  const check = validateHitRollNumber(input.programType, input.rollNumber);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  const emailLower = input.email.toLowerCase();

  if (isSupabaseConfigured) {
    const dupes = await supabaseRest<DbUserRow[]>("achievable_users", {
      query: `roll_number=eq.${encodeURIComponent(check.normalized)}&limit=1`,
    });
    if (dupes[0] && dupes[0].email.toLowerCase() !== emailLower) {
      return {
        ok: false,
        error: "This roll number is already linked to another Google account.",
      };
    }

    const current = await getUserByEmail(emailLower);
    if (!current) {
      return { ok: false, error: "User record not found. Please sign in again." };
    }
    if (current.verificationStatus === "blocked") {
      return { ok: false, error: "This account has been blocked by admin." };
    }

    const updated = await supabaseRest<DbUserRow[]>("achievable_users", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(current.id)}`,
      prefer: "return=representation",
      body: {
        college: "HIT Haldia",
        program_type: input.programType,
        branch: input.branch,
        roll_number: check.normalized,
        verification_status: "verified",
      },
    });
    return { ok: true, user: mapRow(updated[0]) };
  }

  ensureUsersDb();
  const users = readLocalUsers();
  const duplicate = users.find(
    (u) =>
      u.rollNumber?.toUpperCase() === check.normalized &&
      u.email.toLowerCase() !== emailLower
  );
  if (duplicate) {
    return {
      ok: false,
      error: "This roll number is already linked to another Google account.",
    };
  }

  const idx = users.findIndex((u) => u.email.toLowerCase() === emailLower);
  if (idx === -1) {
    return { ok: false, error: "User record not found. Please sign in again." };
  }
  if (users[idx].verificationStatus === "blocked") {
    return { ok: false, error: "This account has been blocked by admin." };
  }

  users[idx] = {
    ...users[idx],
    college: "HIT Haldia",
    programType: input.programType,
    branch: input.branch,
    rollNumber: check.normalized,
    verificationStatus: "verified",
  };

  fs.writeFileSync(USERS_DB_PATH, JSON.stringify(users, null, 2), "utf-8");
  return { ok: true, user: users[idx] };
}

export async function updateUserVerificationStatus(
  id: string,
  status: VerificationStatus
): Promise<TrackedUser | null> {
  if (isSupabaseConfigured) {
    const updated = await supabaseRest<DbUserRow[]>("achievable_users", {
      method: "PATCH",
      query: `id=eq.${encodeURIComponent(id)}`,
      prefer: "return=representation",
      body: { verification_status: status },
    });
    return updated[0] ? mapRow(updated[0]) : null;
  }

  ensureUsersDb();
  const users = readLocalUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  users[idx] = { ...users[idx], verificationStatus: status };
  fs.writeFileSync(USERS_DB_PATH, JSON.stringify(users, null, 2), "utf-8");
  return users[idx];
}
