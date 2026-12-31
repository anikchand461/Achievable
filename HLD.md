# CampusHive (Achievable) — High-Level Design (HLD)

## 1. System Architecture Overview

CampusHive is a multi-platform engineering resource, campus PYQ, hackathon, and student utilities platform consisting of three main tiers:

1. **Web Client (`src/` — Next.js 16 App Router, React 19, Tailwind CSS v4):**
   - Deployed on Vercel (`https://campushivee.vercel.app`).
   - Uses `src/proxy.ts` middleware for session gating and role checks (`OWNER_ONLY_PATHS`).
   - Rewrites all `/api/*` requests via `next.config.ts` (`beforeFiles`) to the FastAPI backend (`BACKEND_URL`).
2. **Native Mobile Client (`mobile/` — Go + Gio + Android Java Bridges):**
   - Built with `gioui.org` compiled to `CampusHive.aar` (`arm64`) and packaged with Gradle (`com.campushive.app`).
   - Communicates directly with the FastAPI backend over HTTPS using `Authorization: Bearer <token>`.
   - Uses JNI bridges (`mobile/android/app/src/main/java/com/campushive/app/`) for Android App Links, native share sheet, gallery DP picker, in-app WebView, system bars, and `FileProvider` APK updates.
3. **API & Aggregation Backend (`backend/` — FastAPI + Uvicorn):**
   - Deployed on Render (`https://campushive-8xrs.onrender.com`).
   - Handles Google OAuth2 (Web cookie + Mobile loopback redirect), user verification & roll-number uniqueness, PYQ Drive sync, OpenGraph/Microlink thumbnail fetching, live scrapers/aggregators (Hackathons, Tech Feed, Good First Issues, Library), and persistent storage.
4. **Database (`backend/db.py`):**
   - Dual-mode adapter: **Neon PostgreSQL** (via `psycopg` connection pool when `DATABASE_URL` is set) or **SQLite** (`.data/campushive.db` for local development).

```mermaid
flowchart LR
    Web["Next.js 16 Web App (Vercel)"] -->|"/api/* rewrite (Cookie)"| API["FastAPI Backend (Render)"]
    Mobile["Go + Gio Android App"] -->|"HTTPS Bearer Token"| API
    Mobile -->|"JNI Bridges"| AndroidOS["Android OS (App Links, Share, Picker, FileProvider)"]
    AndroidOS -->|"https://campushivee.vercel.app/.well-known/assetlinks.json"| Web
    API --> DB["Neon Postgres / SQLite"]
    API --> Ext["External Sources (GitHub, Devfolio, Unstop, Devpost, HN, Dev.to, Drive, Microlink)"]
```

---

## 2. Core System Flows

### 2.1 Authentication & Verification
- **Web:** `/api/auth/google` initiates Google OAuth2 and sets an `HttpOnly` `campushive_session` cookie on `/api/auth/callback/google`. `src/proxy.ts` validates the session against `/api/auth/me` (cached 7 days in-memory) and enforces public vs. authenticated vs. owner-only routes.
- **Mobile:** Opens `/api/auth/google?mobile_redirect=http://127.0.0.1:<port>/callback` in the browser; after Google login, the backend issues a signed Bearer token to the local loopback server, stored locally via `mobile/internal/store`.
- **Verified Student Badge:** Users select from 370 curated colleges (`src/data/colleges.ts` / `mobile/internal/data/colleges.go`) or enter a custom college + university roll number via `POST /api/users/roll-number`. Both `college` and `roll_number` are required for the `VerifiedBadge` tick; roll numbers are unique per university.

### 2.2 Automatic Thumbnail & Logo Fetching
- On `POST /api/submissions` (and lazy backfill on `GET /api/submissions`), `_fetch_page_thumbnail()` resolves preview imagery in priority order:
  1. **YouTube:** `i.ytimg.com` video thumbnails / official oEmbed API.
  2. **GitHub:** `opengraph.githubassets.com` for repos, `github.com/<user>.png` for profiles.
  3. **DEV.to:** Forem public API (`https://dev.to/api/articles/<user>/<slug>`) for `social_image` / `cover_image`.
  4. **HTML Metadata:** Browser-UA fetch parsing `<meta>` (`og:image`, `twitter:image`, `itemprop="image"`) and `<link>` (`image_src`, `apple-touch-icon`, `icon`).
  5. **Microlink Fallback:** `api.microlink.io` for JS-rendered or bot-protected pages.
  6. **Favicon Fallback:** `google.com/s2/favicons?domain=<host>&sz=256`.
- Mobile `ThumbCache` (`mobile/internal/ui/thumb_cache.go`) decodes **JPEG, PNG, GIF, and WebP** (`golang.org/x/image/webp`), downscales via `draw.ApproxBiLinear.Scale`, and caches to disk.

### 2.3 Universal Sharing & Android App Links
- **Shareable URLs:** Every Resource (`/r/<slug>`), PYQ (`/campus?pyq=<id>`), and Hackathon (`/hackathons?id=<id>`) has a Share button on both Web and Mobile.
- **Public Resource Resolution:** `src/app/r/[slug]/page.tsx` is public in `src/proxy.ts` (`instant = false` with `<Suspense>`) and resolves curated slugs statically or community `sub-<id>` slugs from `GET /api/submissions/public/{sub_id}`.
- **Android Deep Linking:**
  - `src/app/.well-known/assetlinks.json/route.ts` serves Digital Asset Links for `com.campushive.app` using `ANDROID_SHA256_FINGERPRINT`.
  - `DeepLinkActivity.java` handles `https://campushivee.vercel.app` (`/r/`, `/campus`, `/hackathons`) and `campushive://` intents, forwarding the URI via `DeepLinkBridge` to `App.CheckPendingDeepLink()` on startup and window resume (`app.ConfigEvent` / `app.ViewEvent`).
  - `OpenInAppBanner` (`src/components/OpenInAppLink.tsx`) renders an `intent://` fallback bar on Android mobile browsers across all pages.

### 2.4 In-App Self-Updater (Mobile)
- `mobile/internal/updater` checks GitHub Releases every 48 hours (`sujitkr268/Achievable` and `anikchand461/Achievable`).
- When a newer tag is found, a progressive **"Update now"** pill appears to the left of the user's DP in the top bar, fills left-to-right as the APK downloads, and installs via `ApkInstaller.java` (`FileProvider` + `REQUEST_INSTALL_PACKAGES`).

---

## 3. Database Schema (`backend/db.py`)

| Table | Purpose | Key Columns |
| :--- | :--- | :--- |
| `users` | Registered users, profiles & verification | `id`, `email`, `name`, `image`, `college`, `university`, `program_type`, `branch`, `roll_number`, `verification_status`, `login_count`, `first_login_at`, `last_login_at`, `last_active_at`, `active_seconds` |
| `submissions` | Community-submitted resources | `id`, `title`, `url`, `shelf`, `type`, `pricing`, `note`, `thumbnail_url`, `submitted_by`, `status`, `created_at` |
| `pyqs` | Custom & Drive-synced PYQs | `id`, `code`, `subject`, `branch`, `semester`, `years`, `url`, `college`, `status`, `submitted_by`, `updated_at` |
| `hidden_items` | Owner-hidden curated items | `item_type`, `item_id`, `hidden_by`, `hidden_at` |
| `user_saved` | Cloud-synced saved slugs & bookmarks | `user_email`, `saved_slugs`, `saved_bookmarks`, `updated_at` |
| `resource_reviews` | User ratings & comments on resources | `id`, `resource_slug`, `user_email`, `user_name`, `rating`, `comment`, `created_at` |

---

## 4. Complete Route Reference

### 4.1 Web Pages (`src/app/`)

| Route | Auth / Access | Description |
| :--- | :--- | :--- |
| `/` | Public | Home landing / dashboard overview (`src/app/page.tsx`) |
| `/login` | Public | Google OAuth sign-in page (`src/app/login/page.tsx`) |
| `/explore` | Authenticated | Full resource library with search, shelf, format, level & pricing filters |
| `/s/[slug]` | Authenticated | Topic shelf detail page (prerendered for 17 shelves) |
| `/r/[slug]` | Public | Resource detail page (curated + `sub-<id>` community picks, preview, save, share, reviews) |
| `/paths` | Authenticated | Sequenced learning roadmaps |
| `/campus` | Authenticated | HIT Haldia / SNU / MAKAUT PYQ Explorer (`?pyq=<id>` deep link), portals & placement tracks |
| `/sgpa` | Authenticated | MAKAUT SGPA, percentage & attendance calculator |
| `/hackathons` | Authenticated | Live hackathons calendar (`?id=<id>` single-hackathon deep link) |
| `/programs` | Owner-only (`proxy.ts`) | Open-source programs & live Good First Issues |
| `/student-deals` | Owner-only (`proxy.ts`) | Curated student deals & perks |
| `/news` | Authenticated | Live tech feed (HN, Dev.to, Lobste.rs) |
| `/research` | Authenticated | IIT/IISc/NIT research desk & DRDO labs |
| `/library` | Authenticated | Open-access engineering books & interactive labs |
| `/cheatsheets` | Authenticated | Developer cheat sheets & quick snippets |
| `/fun` | Authenticated | Break Zone mini-games & utilities |
| `/saved` | Authenticated | Saved resources, PYQs, and hackathons with share & remove |
| `/this-week` | Authenticated | Recently added curated picks |
| `/submit` | Authenticated | Submit a new community resource + view recent submissions |
| `/feedback` | Authenticated | Send feedback / bug report |
| `/profile` | Authenticated | Dedicated Profile & Verification page (DP upload, 370-college autocomplete, roll no, theme, Admin link, sign out) |
| `/admin` | Authenticated (Owner UI) | Moderation queue for submissions, PYQs, users & DAU stats |
| `/about` | Authenticated | About CampusHive & 9-point rubric |
| `/download` | Public | Android APK download & setup guide |
| `/robots.txt` | Public | Robots policy (`src/app/robots.ts`) |
| `/sitemap.xml` | Public | Dynamic XML sitemap (`src/app/sitemap.ts`) |
| `/opengraph-image` | Public | Dynamic OG image (`src/app/opengraph-image.tsx`) |

### 4.2 Web Route Handlers (`src/app/`)

> Note: `next.config.ts` rewrites all `/api/:path*` traffic in `beforeFiles` to `${BACKEND_URL}/api/:path*` (FastAPI). The local `src/app/api/*` route files act as Next.js fallbacks when running without the rewrite.

| Route | Method | Access | Description |
| :--- | :--- | :--- | :--- |
| `/.well-known/assetlinks.json` | `GET` | Public | Android App Links verification JSON (`ANDROID_SHA256_FINGERPRINT`) |
| `/download/android` | `GET` | Public | Redirects/streams latest `CampusHive.apk` from GitHub Releases |
| `/download/android/info` | `GET` | Public | Latest Android release metadata JSON |
| `/search-api` | `GET` | Public | Unified web command-palette search endpoint |
| `/api/auth/[...nextauth]` | `GET`, `POST` | Public | NextAuth fallback handler (rewritten to FastAPI in normal setup) |
| `/api/library` | `GET` | Authenticated | Fallback library route |
| `/api/pdf` | `GET` | Authenticated | Fallback PDF proxy route |
| `/api/pyqs` | `GET`, `POST`, `PATCH`, `DELETE` | Authenticated | Fallback PYQs route |
| `/api/reviews` | `GET`, `POST`, `DELETE` | Authenticated | Fallback reviews route |
| `/api/submissions` | `GET`, `POST`, `PATCH` | Authenticated | Fallback submissions route |
| `/api/users` | `GET`, `POST`, `PATCH` | Authenticated | Fallback users route |

### 4.3 FastAPI Backend Endpoints (`backend/auth.py` & `backend/main.py`)

#### Auth & Health
| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check (`{"ok": true, ...}`) |
| `GET` | `/api/auth/google` | Public | Starts Google OAuth2 flow (supports `mobile_redirect`) |
| `GET` | `/api/auth/callback/google` | Public | Handles Google OAuth2 callback, creates/updates user, sets cookie or redirects mobile token |
| `GET` | `/api/auth/me` | Session / Bearer | Returns current authenticated user profile, `isOwner`, `college`, `rollNumber` |
| `POST` | `/api/auth/logout` | Public | Clears `campushive_session` cookie |

#### Users, Verification & Analytics
| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | Owner | Lists all registered users |
| `POST` | `/api/users` | User | Student verification check-in (`VerifyHitRequest`) with college & roll validation |
| `PATCH` | `/api/users` | Owner | Updates user verification status (`pending`/`verified`/`blocked`) |
| `DELETE` | `/api/users` | Owner | Deletes a user record |
| `POST` | `/api/users/heartbeat` | User | Updates `last_active_at` and `active_seconds` |
| `GET` | `/api/admin/daily-active` | Owner | Returns daily active user (DAU) metrics for date range |
| `POST` | `/api/users/roll-number` | User | Saves/updates required `college` + `rollNumber` for verified tick |
| `POST` | `/api/users/avatar` | User | Updates profile picture (`data:image/...` or `https://...`, max 450 KB) |

#### Community Submissions & Reviews
| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/submissions/public/{sub_id}` | Public | Returns a single approved submission for public `/r/sub-<id>` pages |
| `GET` | `/api/submissions` | User | Lists approved submissions (or all submissions for owner) and backfills missing thumbnails |
| `POST` | `/api/submissions` | User | Creates a pending submission (rate-limited) with automatic thumbnail/logo fetch |
| `PATCH` | `/api/submissions` | Owner | Approves or rejects a submission |
| `DELETE` | `/api/submissions` | Owner | Deletes a submission |
| `GET` | `/api/reviews` | User | Lists reviews for a `resourceSlug` |
| `POST` | `/api/reviews` | User | Posts a rating (1–5) & comment on a resource |
| `DELETE` | `/api/reviews` | Owner / Author | Deletes a review |

#### PYQs, Hidden Items & Bookmarks
| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/pyqs` | User | Lists PYQs (approved, or all for owner) + Drive-synced papers |
| `POST` | `/api/pyqs` | User | Submits a new PYQ (auto-approved for owner, pending for students) |
| `PATCH` | `/api/pyqs` | Owner | Updates PYQ status (`approved`/`rejected`/`pending`) |
| `DELETE` | `/api/pyqs` | Owner | Deletes a PYQ |
| `GET` | `/api/hidden` | User | Lists hidden resource/PYQ IDs |
| `POST` | `/api/hidden` | Owner | Hides a curated resource or PYQ |
| `DELETE` | `/api/hidden` | Owner | Unhides a curated resource or PYQ |
| `GET` | `/api/saved` | User | Returns cloud-synced `savedSlugs` and `savedBookmarks` |
| `PUT` | `/api/saved` | User | Persists `savedSlugs` and `savedBookmarks` |

#### Live Feeds, Search, PDF & Feedback
| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/hackathons` | User | Aggregates live hackathons from Devfolio, Unstop & Devpost |
| `GET` | `/api/programs` | User | Returns open-source mentorship programs |
| `GET` | `/api/issues` | User | Fetches live GitHub Good First Issues |
| `GET` | `/api/news` | User | Aggregates live tech feed from HN, Dev.to & Lobste.rs |
| `GET` | `/api/library` | User | Searches open-access engineering books (OpenLibrary / Gutendex / arXiv) |
| `GET` | `/api/books/pdf` | User | Streams/proxies PDF book content |
| `GET` | `/api/books/viewer` | User | HTML wrapper for inline book viewing |
| `GET` | `/api/pdf` | User | Proxies external `.pdf` URLs for inline viewing |
| `GET` | `/api/search` | User | Unified backend search across PYQs & approved submissions |
| `POST` | `/api/feedback` | User | Sends user feedback email via Resend HTTPS API or SMTP |

### 4.4 Mobile Navigation (`mobile/internal/ui/app.go` & `AndroidManifest.xml`)

#### Top-Level Bottom Dock Tabs (`Tab`)
- `TabExplore` (`ExploreScreen`) — Curated + community resources, filters, and quick stats
- `TabPaths` (`PathsScreen`) — Sequenced learning roadmaps
- `TabSearch` (`SearchScreen`) — Global fuzzy + backend + library search
- `TabCampus` (`CampusScreen`) — PYQ Explorer, SGPA/Attendance calculator, and HIT portals
- `TabMore` (`MoreScreen`) — Hub starting with **Profile**, **Community**, **Tools & Learning**, and **Perks**

#### Sub-Screens (`SubScreen`)
`SubResourceDetail`, `SubAccount` (Profile, DP picker, College/Roll verification, Theme, Update check, Admin Console for owners, Sign Out), `SubHackathons`, `SubNews`, `SubThisWeek`, `SubSemesterMaterials`, `SubSaved`, `SubSubmit`, `SubFeedback`, `SubPrograms`, `SubDeals`, `SubAbout`, `SubAdmin`, `SubResearch`, `SubSGPA`, `SubLibrary`, `SubCheatSheets`, `SubTimer`, `SubFun`, `SubWebView`.

#### Android Activities (`mobile/android/app/src/main/AndroidManifest.xml`)
- `org.gioui.GioActivity` — Main Go + Gio UI activity (`MAIN` / `LAUNCHER`)
- `com.campushive.app.DeepLinkActivity` — Handles `https://campushivee.vercel.app` (`/r/`, `/campus`, `/hackathons`) and `campushive://` (`r`, `campus`, `hackathons`) deep links
- `com.campushive.app.ImagePickerActivity` — Launches Android gallery picker and encodes scaled JPEG data URL
- `com.campushive.app.InAppBrowserActivity` — In-app WebView overlay for external links
