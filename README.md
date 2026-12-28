<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/campushive-logo-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="public/campushive-logo-light.png" />
    <img src="public/campushive-logo-light.png" alt="CampusHive Logo" width="380" />
  </picture>
</p>

<h1 align="center">CampusHive</h1>

<p align="center">
  <strong>Curated engineering resources, HIT Haldia &amp; MAKAUT PYQs, live hackathons, open-source programs, and campus tools — across Web and Native Android.</strong>
</p>

<p align="center">
  <a href="https://github.com/anikchand461/Achievable/releases/latest">
    <img src="https://img.shields.io/badge/Android-Download%20APK-10B981?style=for-the-badge&logo=android&logoColor=white" alt="Download Android APK" />
  </a>
  <img src="https://img.shields.io/badge/Go%20%2B%20Gio-Native%20Mobile-6366F1?style=for-the-badge&logo=go&logoColor=white" alt="Go + Gio" />
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Next.js%2016-Web-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
</p>

---

## Features

### Curated Library & Learning Paths
- **Explore (`/explore`, `/s/[slug]`, `/r/[slug]`):** 48+ hand-picked resources across 17 topic shelves (*DSA & Problem Solving*, *CS Core*, *System Design*, *AI Engineering*, *Frontend*, *Backend*, *HIT & MAKAUT Core*, etc.), tagged by format (`Course`, `Tool`, `Article`, `Book`, `Sheet`) and pricing (`Free`, `Freemium`, `Paid`), with a 9-point rubric breakdown (*Depth*, *Clarity*, *Practicality*).
- **Learning Paths (`/paths`):** Sequenced roadmaps for *CS Foundations*, *Full-Stack Builder*, *AI Engineer*, and *Interviews & Open Source*.
- **Command Palette (`⌘K` / `Ctrl+K`):** Instant search across resources, shelves, deals, and hackathons.

### HIT Haldia & MAKAUT Student Hub (`/campus`)
- **Google OAuth + University Roll Check-In:** Verified HIT student access (`103...` MAKAUT 11-digit format, 1 unique roll number per account).
- **Department-wise PYQ Archive & Live Sync (`/api/pyqs`):** Direct PDFs from HIT portals (`hitcse.in`, `ecehithaldia.in`, `hitche.in`) across **CSE, IT, AIML, ECE, CHE, EE, ME, CE** (Sem 1–8), with live sync and manual `+ Add PYQ`.
- **100-Point MAKAUT MAR Tracker:** Interactive checklist with circular progress gauge and local persistence.
- **MAKAUT SGPA & Percentage Calculator:** Built-in 10-point grading scale (`O=10` to `F=2`) and `(SGPA − 0.75) × 10` conversion.
- **Placement Tracks & Quick Portals:** On-campus & off-campus prep tracks plus links to `hithaldia.ac.in`, Central Library, NPTEL, and `makautexam.net`.

### Live Feeds, Community & Moderation
- **Hackathons & Programs (`/hackathons`, `/programs`):** Live aggregated events from Devfolio, Unstop, and Devpost with countdowns and regional filters, open-source mentorships (GSoC, LFX, Outreachy, MLH), and live GitHub *Good First Issues* (`/api/issues`).
- **Tech Feed (`/news`):** Live developer feed from Hacker News, Dev.to, and Lobste.rs (`/api/news`).
- **Submit & Admin Console (`/submit`, `/admin`):** Resource submission queue, direct email feedback (`/api/feedback`), and owner-only moderation & user management.

### Native Android App (`mobile/` — Go + Gio)
- Built natively with **Go** and **Gio (`gioui.org`)** — not a web wrapper — calling the FastAPI backend directly over HTTPS (`Authorization: Bearer <token>` + loopback Google OAuth).
- **5 Theme Presets:** *Indigo Dark*, *Indigo Light*, *AMOLED*, *Warm Paper*, and *Emerald* via a top-right dropdown selector.
- **Mobile-First UX:** Auto-wrapping `FlowWrap` chips/buttons, Android safe-area insets, bottom-sheet filters, hardware back-button history, and stale-while-revalidate offline caching.
- **Silent 2-Day Auto-Updater & Hive Tap Mini-Game:** Checks GitHub Releases every 48 hours, downloads new APKs silently in the background with an animated progress bar, prompts to install when ready, and includes the **Hive Tap** mini-game during backend cold starts.

---

## Architecture & Project Structure

```text
Achievable/
├── backend/                    # FastAPI backend (Auth, Users, PYQs, Submissions, Live Feeds)
│   ├── auth.py                 # Google OAuth2 + Cookie & Bearer token auth + mobile redirect
│   ├── config.py               # Environment & CORS configuration
│   ├── db.py                   # Dual SQLite (.data/campushive.db) / Neon Postgres adapter
│   ├── main.py                 # All REST API routes & scrapers/aggregators
│   └── requirements.txt
├── mobile/                     # Native Go + Gio Android & Desktop application
│   ├── cmd/CampusHive/         # Android entrypoint + 512x512 launcher icon (appicon.png)
│   ├── internal/
│   │   ├── api/                # FastAPI HTTP client & unit tests
│   │   ├── auth/               # Loopback OAuth flow
│   │   ├── data/               # Ported curated resources, shelves, paths, deals & HIT PYQs
│   │   ├── platform/           # Android JNI URL/APK launcher & desktop openers
│   │   ├── store/              # Local JSON persistence & offline cache
│   │   ├── ui/                 # Screens, FlowWrap, Theme engine, BottomSheets & Hive Tap
│   │   └── updater/            # Silent 2-day GitHub Releases APK updater
│   └── CampusHive.apk          # Prebuilt arm64 Android APK
├── public/
│   └── CampusHive.apk          # Hosted directly on the web at /CampusHive.apk
├── src/                        # Next.js 16 (App Router, React 19, Tailwind CSS v4)
└── .github/workflows/
    └── android-apk.yml         # CI/CD workflow to build & release CampusHive.apk
```

---

## Local Setup

### 1. Environment Variables
Copy `.env.example` to `.env.local` and configure your credentials:

```bash
cp .env.example .env.local
```

Key variables:
- `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` (from Google Cloud Console)
- `NEXTAUTH_URL=http://localhost:3000` (or `FRONTEND_URL`)
- `NEXTAUTH_SECRET` (32+ character random secret)
- `ADMIN_EMAIL` (comma-separated owner email(s))
- `DATABASE_URL` (optional Neon Postgres URL; defaults to local SQLite in `.data/`)

### 2. Run the FastAPI Backend
```bash
cd backend
python3 -m pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Run the Next.js Web App
```bash
npm install
npm run dev
```
Open `http://localhost:3000` (Next.js rewrites `/api/*` to the FastAPI backend).

### 4. Run or Build the Native Mobile App (`mobile/`)
- **Run on Desktop (macOS / Linux / Windows):**
  ```bash
  cd mobile
  go test ./...
  go run ./cmd/CampusHive
  ```
- **Build Android APK (`arm64`):**
  ```bash
  cd mobile
  ANDROID_HOME=~/Library/Android/sdk gogio -target android -arch arm64 -o CampusHive.apk ./cmd/CampusHive
  ```

---

## Automated APK Releases (CI/CD)

Pushing a version tag (`v*`) or triggering **Run workflow** in GitHub Actions runs `.github/workflows/android-apk.yml`:
```bash
git tag v1.0.1
git push origin v1.0.1
```
This runs `go test`, compiles `CampusHive.apk` with the tag version embedded, and publishes a GitHub Release on `anikchand461/Achievable` (and `sujitkr268/Achievable` when `UPSTREAM_RELEASE_TOKEN` is configured in repository secrets).
