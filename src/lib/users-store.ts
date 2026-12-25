import fs from "node:fs";
import path from "node:path";

export type VerificationStatus = "unverified" | "verified" | "blocked";
export type HitProgramType = "B.Tech (MAKAUT)" | "M.Tech" | "MCA / BCA";

export interface TrackedUser {
  id: string;
  email: string;
  name: string;
  image?: string;
  university?: string;
  college?: string;
  programType?: HitProgramType;
  branch?: string;
  rollNumber?: string;
  verificationStatus: VerificationStatus;
  loginCount: number;
  firstLoginAt: string;
  lastLoginAt: string;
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

export function readTrackedUsers(): TrackedUser[] {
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

export function getUserByEmail(email: string): TrackedUser | undefined {
  return readTrackedUsers().find(
    (u) => u.email.toLowerCase() === email.toLowerCase()
  );
}

export function recordUserLogin(input: {
  email: string;
  name?: string | null;
  image?: string | null;
}): TrackedUser {
  ensureUsersDb();
  const users = readTrackedUsers();
  const now = new Date().toISOString();
  const idx = users.findIndex(
    (u) => u.email.toLowerCase() === input.email.toLowerCase()
  );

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
    email: input.email,
    name: input.name || input.email.split("@")[0],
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

export function verifyHitStudent(input: {
  email: string;
  programType: HitProgramType;
  branch: string;
  rollNumber: string;
}): { ok: boolean; user?: TrackedUser; error?: string } {
  const check = validateHitRollNumber(input.programType, input.rollNumber);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  ensureUsersDb();
  const users = readTrackedUsers();

  const duplicate = users.find(
    (u) =>
      u.rollNumber?.toUpperCase() === check.normalized &&
      u.email.toLowerCase() !== input.email.toLowerCase()
  );
  if (duplicate) {
    return {
      ok: false,
      error: "This roll number is already linked to another Google account.",
    };
  }

  const idx = users.findIndex(
    (u) => u.email.toLowerCase() === input.email.toLowerCase()
  );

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

export function updateUserVerificationStatus(
  id: string,
  status: VerificationStatus
): TrackedUser | null {
  ensureUsersDb();
  const users = readTrackedUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  users[idx] = { ...users[idx], verificationStatus: status };
  fs.writeFileSync(USERS_DB_PATH, JSON.stringify(users, null, 2), "utf-8");
  return users[idx];
}
