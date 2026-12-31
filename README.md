<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/campushive-logo-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="public/campushive-logo-light.png" />
    <img src="public/campushive-logo-light.png" alt="CampusHive Logo" width="380" />
  </picture>
</p>

<p align="center">
  <strong>Curated engineering resources, HIT Haldia &amp; MAKAUT PYQs, live hackathons, open-source programs, and campus tools — across Web and Native Android.</strong>
</p>

<p align="center">
  <a href="https://github.com/sujitkr268/Achievable/releases/latest">
    <img src="https://img.shields.io/badge/Android-Download%20APK-10B981?style=for-the-badge&logo=android&logoColor=white" alt="Download Android APK" />
  </a>
  <img src="https://img.shields.io/badge/Go%20%2B%20Gio-Native%20Mobile-6366F1?style=for-the-badge&logo=go&logoColor=white" alt="Go + Gio" />
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Next.js%2016-Web-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
</p>

---

## Features

### Curated Library, Learning Paths & Sharing
- **Explore (`/explore`, `/s/[slug]`, `/r/[slug]`):** Hand-picked resources across 17 topic shelves (*DSA & Problem Solving*, *CS Core*, *System Design*, *AI Engineering*, *Frontend*, *Backend*, *HIT & MAKAUT Core*, etc.), tagged by format (`Course`, `Tool`, `Article`, `Book`, `Sheet`) and pricing (`Free`, `Freemium`, `Paid`), with a 9-point rubric breakdown (*Depth*, *Clarity*, *Practicality*).
- **Automatic Thumbnails & Site Logos:** Backend automatically resolves OpenGraph/Twitter images, `dev.to` article covers, GitHub social cards, YouTube thumbnails/oEmbed, Microlink metadata fallbacks, and favicons; Mobile decodes JPEG, PNG, GIF, and WebP thumbnails.
- **Smart In-App Preview Modal:** Loading indicator + instant fallback card with **Open Official Tab** for sites that block iframe embedding (`dev.to`, `github.com`, `medium.com`, etc.).
- **Universal Sharing & Android App Links:** Share buttons across resources (`/r/[slug]`), PYQs (`/campus?pyq=...`), hackathons (`/hackathons?id=...`), and saved items. Shared links open directly inside the Android app when installed (`/.well-known/assetlinks.json` + `campushive://` + Web `Open in App` banner), or fall back to the exact web page.
- **Learning Paths (`/paths`):** Sequenced roadmaps for *CS Foundations*, *Full-Stack Builder*, *AI Engineer*, and *Interviews & Open Source*.
- **Command Palette (`⌘K` / `Ctrl+K`):** Instant search across resources, shelves, deals, and hackathons.

### Profile, Verified Student Badge & College Autocomplete
- **Dedicated Profile & Account Page (`/profile` on Web, Account screen on Mobile):**
  - **Custom Profile Photo (DP):** Upload/crop via Web file picker or native Android gallery picker (`POST /api/users/avatar`).
  - **Verified Tick (`VerifiedBadge`):** Live searchable college autocomplete across **370 colleges** (West Bengal universities, engineering/medical/degree/polytechnic colleges + major Indian institutes) or any custom college name + university roll number (`POST /api/users/roll-number`).
  - **Appearance, Admin Console (owners) & Sign Out** consolidated cleanly in Profile.

### HIT Haldia & MAKAUT Student Hub (`/campus`)
- **Department-wise PYQ Archive & Live Sync (`/api/pyqs`):** Direct PDFs from HIT portals (`hitcse.in`, `ecehithaldia.in`, `hitche.in`) across **CSE, IT, AIML, ECE, CHE, EE, ME, CE** (Sem 1–8), with live sync and manual `+ Add PYQ`.
- **100-Point MAKAUT MAR Tracker:** Interactive checklist with circular progress gauge and local persistence.
- **MAKAUT SGPA & Percentage Calculator:** Built-in 10-point grading scale (`O=10` to `F=2`) and `(SGPA − 0.75) × 10` conversion.
- **Placement Tracks & Quick Portals:** On-campus & off-campus prep tracks plus links to `hithaldia.ac.in`, Central Library, NPTEL, and `makautexam.net`.

### Live Feeds, Community & Moderation
- **Hackathons & Programs (`/hackathons`, `/programs`):** Live aggregated events from Devfolio, Unstop, and Devpost with countdowns and regional filters, open-source mentorships (GSoC, LFX, Outreachy, MLH), and live GitHub *Good First Issues* (`/api/issues`).
- **Tech Feed (`/news`):** Live developer feed from Hacker News, Dev.to, and Lobste.rs (`/api/news`).
- **Submit & Admin Console (`/submit`, `/admin`):** Resource submission queue, direct email feedback (`/api/feedback` via Resend/SMTP), and owner-only moderation & user management.

### Native Android App (`mobile/` — Go + Gio)
- Built natively with **Go** and **Gio (`gioui.org`)** — calling the FastAPI backend directly over HTTPS (`Authorization: Bearer <token>` + loopback Google OAuth).
- **Android Native Integrations (`mobile/android/`):** `DeepLinkActivity` (App Links & `campushive://`), `ImagePickerActivity` (gallery DP upload), `ShareHelper` (native Android share sheet), `InAppBrowserActivity`, `ApkInstaller` (`FileProvider`), and `SystemBars`.
- **5 Theme Presets:** *Indigo Dark*, *Indigo Light*, *AMOLED*, *Warm Paper*, and *Emerald* (accessible from the Profile/Account page).
- **Top-Bar Progressive Auto-Updater:** Checks GitHub Releases every 48 hours, displays an **"Update now"** pill to the left of your DP in the top bar, fills progressively (`Updating X%`) while downloading the APK, and launches the installer when ready.

---

## Architecture & Project Structure

```text
Achievable/
├── backend/                    # FastAPI backend (Auth, Users, PYQs, Submissions, Live Feeds)
│   ├── auth.py                 # Google OAuth2 + Cookie & Bearer token auth + mobile redirect
│   ├── config.py               # Environment & CORS configuration
│   ├── db.py                   # Dual SQLite (.data/campushive.db) / Neon Postgres adapter
│   ├── drive_sync.py           # Google Drive PYQ sync worker
│   ├── main.py                 # All REST API routes, thumbnail fetcher & aggregators
│   └── requirements.txt
├── mobile/                     # Native Go + Gio Android & Desktop application
│   ├── android/                # Gradle project, AndroidManifest & Java native bridges
│   ├── cmd/CampusHive/         # Android/Desktop entrypoint + launcher icon
│   └── internal/
│       ├── api/                # FastAPI HTTP client & unit tests
│       ├── auth/               # Loopback OAuth flow
│       ├── data/               # Curated resources, shelves, paths, deals, colleges & PYQs
│       ├── platform/           # Android JNI bridges (deep links, share, DP picker, APK install)
│       ├── store/              # Local JSON persistence & offline cache
│       ├── ui/                 # Screens, Theme engine, ThumbCache (JPEG/PNG/GIF/WebP) & Hive Tap
│       └── updater/            # Silent 2-day GitHub Releases APK updater
├── src/                        # Next.js 16 (App Router, React 19, Tailwind CSS v4)
│   ├── app/                    # Pages (/explore, /campus, /hackathons, /profile, /r/[slug], etc.)
│   │   └── .well-known/        # Android App Links assetlinks.json route
│   ├── components/             # AppShell, SiteHeader, CollegeAutocomplete, ShareButton, etc.
│   ├── data/                   # Static resources, shelves, paths, hackathons & 370 colleges
│   └── lib/                    # Backend helpers, share helper, fuzzy search & stores
└── .github/workflows/
    └── android-apk.yml         # CI/CD workflow to build & release signed CampusHive.apk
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
- `BACKEND_URL` (FastAPI URL for Next.js `/api/*` rewrites; required on Vercel)
- `ADMIN_EMAIL` (comma-separated owner email(s))
- `DATABASE_URL` (optional Neon Postgres URL; defaults to local SQLite in `.data/`)
- `ANDROID_SHA256_FINGERPRINT` (release keystore SHA-256 for `/.well-known/assetlinks.json`)
- `RESEND_API_KEY` (optional, for feedback emails on Render)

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
- **Build Android AAR & Signed APK (`arm64`):**
  ```bash
  cd mobile
  gogio -target android -buildmode archive -arch arm64 -o android/app/libs/CampusHive.aar ./cmd/CampusHive
  cd android && ./gradlew assembleRelease
  ```

---

## Automated APK Releases (CI/CD)

Pushing a version tag (`v*`) or triggering **Run workflow** in GitHub Actions runs `.github/workflows/android-apk.yml`:
```bash
git tag v1.0.69
git push origin v1.0.69
```
This runs `go test`, compiles `CampusHive.aar` + signed `CampusHive.apk`, and publishes a GitHub Release on `anikchand461/Achievable` (and `sujitkr268/Achievable` when `UPSTREAM_RELEASE_TOKEN` is configured).
