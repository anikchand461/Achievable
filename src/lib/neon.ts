import { neon } from "@neondatabase/serverless";

const DATABASE_URL = process.env.DATABASE_URL ?? "";

export const isNeonConfigured = Boolean(DATABASE_URL);

let schemaReadyPromise: Promise<void> | null = null;

export function getSql() {
  if (!DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return neon(DATABASE_URL);
}

export async function ensureNeonSchema(): Promise<void> {
  if (!DATABASE_URL) return;
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const sql = getSql();
      await sql`
        create table if not exists achievable_users (
          id text primary key,
          email text unique not null,
          name text not null,
          image text,
          college text,
          university text,
          program_type text,
          branch text,
          roll_number text unique,
          verification_status text not null default 'unverified',
          login_count integer not null default 1,
          first_login_at timestamptz not null default now(),
          last_login_at timestamptz not null default now()
        )
      `;
      await sql`
        create table if not exists achievable_submissions (
          id text primary key,
          title text not null,
          url text not null,
          shelf text not null,
          type text not null,
          pricing text not null,
          note text not null default '',
          status text not null default 'pending',
          created_at text not null
        )
      `;
      await sql`
        alter table achievable_submissions add column if not exists submitted_by text
      `;
      await sql`
        alter table achievable_submissions add column if not exists thumbnail_url text
      `;
      await sql`
        create table if not exists achievable_pyqs (
          id text primary key,
          code text not null,
          subject text not null,
          branch text not null,
          semester integer not null,
          years text not null,
          url text not null,
          college text,
          resource_slug text,
          updated_at text not null
        )
      `;
      await sql`
        alter table achievable_pyqs add column if not exists college text
      `;
      await sql`
        create table if not exists resource_reviews (
          id text primary key,
          resource_slug text not null,
          user_email text not null,
          user_name text not null,
          rating integer not null,
          comment text not null,
          created_at text not null
        )
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}
