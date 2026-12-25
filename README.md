# Achievable

Curated learning resources, semester PYQs, hackathons, open-source programs, and student deals for developers and **Haldia Institute of Technology (HIT)** students.

## Features

- **Curated Library (`/explore`, `/s/[slug]`, `/r/[slug]`):**
  - 16+ topic shelves (*DSA & Problem Solving*, *CS Core*, *System Design*, *AI Engineering*, *Frontend*, *Backend*, *HIT & MAKAUT Core*, etc.).
  - Tagged by format (`Course`, `Tool`, `Article`, `Book`, `Sheet`) and pricing (`Free`, `Freemium`, `Paid`).
  - 9-point rubric breakdown (*Depth*, *Clarity*, *Practicality*) and editorial reviews on every resource page.
- **HIT Haldia Student Hub (`/campus`):**
  - **Google OAuth + University Roll Number Check-In:** Verified HIT student access (`103...` MAKAUT 11-digit format or HIT format, 1 unique roll number per Google account).
  - **Department-wise PYQ Archive & Sync (`/api/pyqs`):** Direct PDFs from HIT departmental portals (`hitcse.in`, `ecehithaldia.in`, `hitche.in`) across **CSE, IT, AIML, ECE, CHE, EE, ME, CE** (Sem 1–8), with a sync endpoint to pull newly uploaded PDFs.
  - **100-Point MAKAUT MAR Tracker:** Interactive checklist persisted in `localStorage`.
  - **MAKAUT SGPA & Percentage Calculator:** Built-in 10-point grading scale (`O=10` to `F=2`) and `(SGPA - 0.75) × 10` conversion.
  - **Placement Tracks & HIT Portals:** On-campus (TCS NQT, Infosys, Cognizant) & off-campus product/OSS prep, plus quick links to `hithaldia.ac.in`, Central Library, NPTEL, and `makautexam.net`.
- **Learning Paths (`/paths`):** Sequenced roadmaps for *CS Foundations*, *Full-Stack Builder*, *AI Engineer*, and *Interviews & Open Source*.
- **Hackathons & Programs (`/hackathons`, `/programs`):** Dynamic deadline countdowns, regional filters, open-source mentorships (GSoC, LFX, Outreachy, MLH), and a live GitHub *Good First Issues* feed (`/api/issues`).
- **Student Deals (`/student-deals`):** Filterable student perks across 8 categories + *Free only* toggle.
- **Command Palette (`⌘K` / `Ctrl+K`):** Instant keyboard-navigable search across resources, shelves, deals, and hackathons.
- **Submit & Moderation (`/submit`, `/admin`):** File-backed submission queue (`.data/submissions.json`), auto-publishing approved picks to `/explore`, plus user login & roll-number verification management (`.data/users.json`).

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 + `Geist` & `Geist Mono` fonts (Light & Dark mode)
- **Auth:** NextAuth.js (Google OAuth)
- **Icons:** `lucide-react`

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Google OAuth credentials from Google Cloud Console:
   ```bash
   cp .env.example .env.local
   ```
   Required variables:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `NEXTAUTH_URL=http://localhost:3000`
   - `NEXTAUTH_SECRET` (random 32+ character string)

   Authorized redirect URI in Google Cloud Console:
   `http://localhost:3000/api/auth/callback/google` (and `https://your-domain.vercel.app/api/auth/callback/google` for production).

3. **Optional — Persistent Production Storage (Supabase):**
   Locally, users, submissions, and PYQs are stored in `.data/*.json`. For **Vercel** production persistence:
   - Create a free project on [Supabase](https://supabase.com).
   - Run the SQL in [`supabase/schema.sql`](supabase/schema.sql) inside the Supabase SQL Editor.
   - Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to `.env.local` and Vercel Environment Variables.

3. **Run development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Production build:**
   ```bash
   npm run build
   npm start
   ```

## Project Structure

- `src/app/` — App Router pages and API routes (`/api/auth`, `/api/pyqs`, `/api/submissions`, `/api/users`, `/api/issues`)
- `src/components/` — UI components (`SiteHeader`, `CommandPalette`, `CampusGate`, `PyqExplorer`, `MarTracker`, `CgpaCalculator`, etc.)
- `src/data/` — Curated shelves, resources, learning paths, hackathons, student deals, and HIT/MAKAUT PYQs
- `src/lib/` — Auth config and file-backed stores (`.data/`)
