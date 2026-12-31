# CampusHive Android Mobile App (Go + Gio)

Native Android application built with **Go** and **Gio (`gioui.org`)**, communicating directly with the FastAPI backend (`backend/`).

## Features Included

- **Native Google OAuth + Bearer Session:** Loopback OAuth flow (`http://127.0.0.1:<port>/callback`) + manual token fallback + configurable backend URL.
- **Dedicated Account / Profile Screen:** Tap your top-bar DP (or Profile at the top of More) to change your DP (`ImagePickerActivity`), enter your college (live autocomplete across 370 WB + Indian colleges) & university roll number for a verified tick, switch theme presets, check for updates, open Admin Console (owners), or sign out.
- **Explore & Search:** Curated resources + live approved community submissions (`/api/submissions`) with JPEG/PNG/GIF/WebP thumbnail caching, shelf/type/pricing/sort filters, and 9-point rubric detail view.
- **Sharing & Deep Linking:** Curved-arrow Share button on resources, PYQs, and hackathons (`ACTION_SEND` share sheet) + Android App Links (`https://campushivee.vercel.app/...`) and `campushive://` deep linking via `DeepLinkActivity`.
- **Learning Paths:** Sequenced roadmaps (*CS Foundations*, *Full-Stack Builder*, *AI Engineer*, *Interviews & Open Source*).
- **HIT Haldia Campus Hub:** PYQ Archive + live `hitcse.in` sync + manual `+ Add PYQ`, 100-point MAR Tracker, MAKAUT SGPA Calculator, and HIT portals.
- **Live Hackathons (`/api/hackathons`):** Devfolio, Unstop, Devpost + curated events with countdowns & region filters.
- **More Hub:** Profile, Hackathons, Tech Feed, This Week, Saved Bookmarks, Submit Resource & Feedback, Open Source Programs & Good First Issues, Student Deals, and Tools.
- **Top-Bar Progressive Auto-Updater:** Automatically detects new GitHub Releases, shows an **"Update now"** pill beside your DP that fills progressively while downloading, and launches the `FileProvider` APK installer when ready.

## Build Android APK

Requires Android SDK & NDK (`ANDROID_HOME`), Java 17, Gradle, and `gogio`:

```bash
cd mobile
gogio -target android -buildmode archive -arch arm64 -o android/app/libs/CampusHive.aar ./cmd/CampusHive
cd android
./gradlew assembleRelease
```

> Note: On an Android Emulator, use `http://10.0.2.2:8000` to reach a local FastAPI server (`uvicorn main:app --host 0.0.0.0 --port 8000`). Release builds default to `ProductionBackendURL`.

## Run on Desktop (macOS / Linux / Windows)

```bash
cd mobile
go run ./cmd/CampusHive
```
