import fs from "node:fs";
import path from "node:path";
import { ensureNeonSchema, getSql, isNeonConfigured } from "./neon";

export interface ResourceReview {
  id: string;
  resourceSlug: string;
  userEmail: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface DbReviewRow {
  id: string;
  resource_slug: string;
  user_email: string;
  user_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

function mapRow(row: DbReviewRow): ResourceReview {
  return {
    id: row.id,
    resourceSlug: row.resource_slug,
    userEmail: row.user_email,
    userName: row.user_name,
    rating: Number(row.rating),
    comment: row.comment,
    createdAt: row.created_at,
  };
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DATA_DIR, "reviews.json");

function ensureDb(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, "[]", "utf-8");
  }
}

function readLocalReviews(): ResourceReview[] {
  try {
    ensureDb();
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function readReviewsBySlug(slug: string): Promise<ResourceReview[]> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) return [];

  if (isNeonConfigured) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = (await sql`
      select * from resource_reviews
      where resource_slug = ${cleanSlug}
      order by created_at desc, id desc
    `) as DbReviewRow[];
    return rows.map(mapRow);
  }

  return readLocalReviews()
    .filter((r) => r.resourceSlug === cleanSlug)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createReview(input: {
  resourceSlug: string;
  userEmail: string;
  userName: string;
  rating: number;
  comment: string;
}): Promise<ResourceReview> {
  const id = `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const createdAt = new Date().toISOString();

  if (isNeonConfigured) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = (await sql`
      insert into resource_reviews (id, resource_slug, user_email, user_name, rating, comment, created_at)
      values (${id}, ${input.resourceSlug}, ${input.userEmail}, ${input.userName}, ${input.rating}, ${input.comment}, ${createdAt})
      returning *
    `) as DbReviewRow[];
    return mapRow(rows[0]);
  }

  ensureDb();
  const list = readLocalReviews();
  const created: ResourceReview = {
    id,
    resourceSlug: input.resourceSlug,
    userEmail: input.userEmail,
    userName: input.userName,
    rating: input.rating,
    comment: input.comment,
    createdAt,
  };
  fs.writeFileSync(DB_PATH, JSON.stringify([created, ...list], null, 2), "utf-8");
  return created;
}

export async function deleteReview(id: string): Promise<boolean> {
  const cleanId = id.trim();
  if (!cleanId) return false;

  if (isNeonConfigured) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = (await sql`
      delete from resource_reviews where id = ${cleanId} returning id
    `) as { id: string }[];
    return rows.length > 0;
  }

  ensureDb();
  const list = readLocalReviews();
  const next = list.filter((r) => r.id !== cleanId);
  if (next.length === list.length) return false;
  fs.writeFileSync(DB_PATH, JSON.stringify(next, null, 2), "utf-8");
  return true;
}
