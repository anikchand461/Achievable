# CampusHive Android Mobile App (Go + Gio)

Native Android application built with **Go** and **Gio (`gioui.org`)**, communicating directly with the FastAPI backend (`backend/`).

## Features Included

- **Native Google OAuth + Bearer Session:** Loopback OAuth flow (`http://127.0.0.1:<port>/callback`) + manual token fallback + configurable backend URL.
- **Explore Library:** 48 curated resources + live approved community submissions (`/api/submissions`), search, shelf/type/pricing/sort filters, 9-point rubric detail view.
- **Learning Paths:** Sequenced roadmaps (*CS Foundations*, *Full-Stack Builder*, *AI Engineer*, *Interviews & Open Source*).
- **HIT Haldia Campus Hub:**
  - Roll-number check-in gate (`GET/POST /api/users`)
  - PYQ Archive + live `hitcse.in` sync + manual `+ Add PYQ` (`/api/pyqs`)
  - 100-Point MAKAUT MAR Tracker (persisted locally)
  - MAKAUT SGPA & Percentage Calculator
  - HIT Official Portals & Placement Tracks
- **Live Hackathons (`/api/hackathons`):** Devfolio, Unstop, Devpost + curated events with countdowns & region filters.
- **More Hub:** Tech Feed (`/api/news`), This Week, Saved Bookmarks, Submit Resource & Feedback (`/api/submissions`, `/api/feedback`), Open Source Programs & Good First Issues (`/api/issues`), Student Deals, and Owner-only Admin Console.

## Build Android APK

Requires Android SDK & NDK (`ANDROID_SDK_ROOT`) and `gogio`:

```bash
cd mobile
ANDROID_SDK_ROOT=~/Library/Android/sdk gogio -target android -o CampusHive.apk .
```

> Note: On an Android Emulator, use `http://10.0.2.2:8000` (default) to reach FastAPI running on your host machine (`uvicorn main:app --host 0.0.0.0 --port 8000`). On a physical Android device on the same Wi-Fi, set the Backend URL to your computer's LAN IP (e.g. `http://192.168.1.x:8000`).

## Run on Desktop (macOS / Linux / Windows)

```bash
cd mobile
go run .
```
