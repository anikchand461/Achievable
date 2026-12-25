import json
import sqlite3
from pathlib import Path
from config import DATA_DIR, DB_PATH


def get_connection() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create tables and import any existing JSON seed data once."""
    legacy_db = DATA_DIR / "achievable.db"
    if legacy_db.exists() and not DB_PATH.exists():
        legacy_db.rename(DB_PATH)
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                image TEXT,
                university TEXT,
                college TEXT,
                program_type TEXT,
                branch TEXT,
                roll_number TEXT,
                verification_status TEXT NOT NULL DEFAULT 'unverified',
                login_count INTEGER NOT NULL DEFAULT 1,
                failed_roll_attempts INTEGER NOT NULL DEFAULT 0,
                roll_locked_until TEXT,
                first_login_at TEXT NOT NULL,
                last_login_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS submissions (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                url TEXT NOT NULL,
                shelf TEXT NOT NULL,
                type TEXT NOT NULL,
                pricing TEXT NOT NULL,
                note TEXT,
                status TEXT NOT NULL DEFAULT 'pending',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS pyqs (
                id TEXT PRIMARY KEY,
                code TEXT NOT NULL,
                subject TEXT NOT NULL,
                branch TEXT NOT NULL,
                semester INTEGER NOT NULL,
                years TEXT NOT NULL,
                url TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )
        _migrate_json_if_empty(conn)
        existing_cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(users)").fetchall()
        }
        if "university" not in existing_cols:
            conn.execute("ALTER TABLE users ADD COLUMN university TEXT")
        if "failed_roll_attempts" not in existing_cols:
            conn.execute(
                "ALTER TABLE users ADD COLUMN failed_roll_attempts INTEGER NOT NULL DEFAULT 0"
            )
        if "roll_locked_until" not in existing_cols:
            conn.execute("ALTER TABLE users ADD COLUMN roll_locked_until TEXT")
        conn.execute("DROP INDEX IF EXISTS idx_users_roll_number_unique")
        try:
            conn.execute(
                """
                CREATE UNIQUE INDEX IF NOT EXISTS idx_users_univ_roll_unique
                ON users (LOWER(COALESCE(university, 'MAKAUT')), UPPER(roll_number))
                WHERE roll_number IS NOT NULL AND roll_number != ''
                """
            )
        except sqlite3.IntegrityError:
            pass


def _load_json(path: Path) -> list[dict]:
    if not path.exists():
        return []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except Exception:
        return []


def _migrate_json_if_empty(conn: sqlite3.Connection) -> None:
    if conn.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0:
        for u in _load_json(DATA_DIR / "users.json"):
            conn.execute(
                """
                INSERT OR IGNORE INTO users (
                    id, email, name, image, college, program_type, branch,
                    roll_number, verification_status, login_count,
                    first_login_at, last_login_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    u.get("id"),
                    u.get("email"),
                    u.get("name", ""),
                    u.get("image"),
                    u.get("college"),
                    u.get("programType"),
                    u.get("branch"),
                    u.get("rollNumber"),
                    u.get("verificationStatus", "unverified"),
                    u.get("loginCount", 1),
                    u.get("firstLoginAt", ""),
                    u.get("lastLoginAt", ""),
                ),
            )

    if conn.execute("SELECT COUNT(*) FROM submissions").fetchone()[0] == 0:
        for s in _load_json(DATA_DIR / "submissions.json"):
            conn.execute(
                """
                INSERT OR IGNORE INTO submissions (
                    id, title, url, shelf, type, pricing, note, status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    s.get("id"),
                    s.get("title", ""),
                    s.get("url", ""),
                    s.get("shelf", "dsa"),
                    s.get("type", "Course"),
                    s.get("pricing", "Free"),
                    s.get("note", ""),
                    s.get("status", "pending"),
                    s.get("createdAt", ""),
                ),
            )

    if conn.execute("SELECT COUNT(*) FROM pyqs").fetchone()[0] == 0:
        for p in _load_json(DATA_DIR / "pyqs.json"):
            conn.execute(
                """
                INSERT OR IGNORE INTO pyqs (
                    id, code, subject, branch, semester, years, url, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    p.get("id"),
                    p.get("code", ""),
                    p.get("subject", ""),
                    p.get("branch", "CSE"),
                    int(p.get("semester", 1)),
                    p.get("years", "2025"),
                    p.get("url", ""),
                    p.get("updatedAt", ""),
                ),
            )
