# Contributing to CampusHive

Thank you for your interest in contributing to **CampusHive**! Whether you are fixing a responsive layout bug, adding a curated engineering course, updating HIT/MAKAUT PYQs, or improving the FastAPI backend or Go Android app, your contributions are welcome.

Before contributing, please read our [Code of Conduct](./CODE_OF_CONDUCT.md).

---

## Ways to Contribute

1. **Curated Resources & Shelves (`src/data/resources.ts`, `src/data/shelves.ts`):**
   - Add high-signal, free-first courses, books, tools, or cheat sheets with accurate tags, pricing (`Free` / `Freemium` / `Paid`), and a fair `1–9` score.
2. **HIT & MAKAUT PYQs (`src/data/makaut.ts`):**
   - Add verified, publicly accessible question paper PDFs or official department portals across `CSE`, `IT`, `AIML`, `ECE`, `CHE`, `EE`, `ME`, and `CE`.
3. **Web Frontend (`src/`):**
   - Next.js 16 (App Router), React 19, Tailwind CSS v4.
   - Keep all UI changes responsive across mobile (`320px+`), tablet, laptop, and desktop, and verify both **Light** and **Dark** themes.
4. **Backend API (`backend/`):**
   - FastAPI (`auth.py`, `db.py`, `main.py`) with dual SQLite (`.data/campushive.db`) and Neon Postgres support.
5. **Native Android App (`mobile/`):**
   - Built in Go + Gio (`gioui.org`).

---

## Local Development Setup

### 1. Clone & Configure Environment
```bash
git clone https://github.com/sujitkr268/Achievable.git
cd Achievable
cp .env.example .env.local
```

### 2. Web App (`Next.js 16`)
```bash
npm install
npm run dev
```
The web app runs on `http://localhost:3000`.

### 3. Backend (`FastAPI`)
```bash
cd backend
python3 -m pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 4. Mobile App (`Go + Gio`)
```bash
cd mobile
go test ./...
go run ./cmd/CampusHive
```

---

## Pull Request Checklist

Before opening a pull request, please verify:

- [ ] **Typecheck & Build pass:** Run `npx tsc --noEmit` and `npm run build` with zero errors.
- [ ] **Linting:** Run `npx eslint <your-changed-files>` with zero new errors.
- [ ] **Responsive & Theme Check:** Confirm your UI changes work cleanly on mobile, tablet, and desktop in both Light and Dark mode.
- [ ] **No Secrets Committed:** Never commit `.env.local`, API keys, OAuth secrets, or local `.data/` database files.
- [ ] **Clear Commit Messages:** Use concise prefixes like `feat:`, `fix:`, `style:`, or `docs:`.

---

## Reporting Bugs or Suggesting Features

Open an issue on GitHub (`https://github.com/sujitkr268/Achievable/issues`) with:
- A clear title and steps to reproduce (or feature use case)
- Screenshots for UI/responsive issues (mentioning light/dark mode and screen size)
