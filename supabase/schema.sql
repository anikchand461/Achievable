-- Run this in your Supabase SQL Editor to enable persistent storage on Vercel

create table if not exists public.achievable_users (
  id text primary key,
  email text unique not null,
  name text not null,
  image text,
  college text,
  program_type text,
  branch text,
  roll_number text unique,
  verification_status text not null default 'unverified',
  login_count integer not null default 1,
  first_login_at timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);

create table if not exists public.achievable_submissions (
  id text primary key,
  title text not null,
  url text not null,
  shelf text not null,
  type text not null,
  pricing text not null,
  note text not null default '',
  status text not null default 'pending',
  created_at text not null
);

create table if not exists public.achievable_pyqs (
  id text primary key,
  code text not null,
  subject text not null,
  branch text not null,
  semester integer not null,
  years text not null,
  url text not null,
  resource_slug text,
  updated_at text not null
);
