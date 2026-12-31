from contextlib import contextmanager
import json
from pathlib import Path
from queue import Empty, Full, LifoQueue
import sqlite3
import threading
from config import DATA_DIR, DATABASE_URL, DB_PATH

_PG_POOL_MAX = 10
_pg_pool: LifoQueue = LifoQueue(maxsize=_PG_POOL_MAX)
_pg_pool_lock = threading.Lock()


def _create_pg_connection():
    import psycopg
    from psycopg.rows import dict_row

    return psycopg.connect(
        DATABASE_URL,
        row_factory=dict_row,
        prepare_threshold=None,
        connect_timeout=10,
    )


def _is_pg_connection_alive(conn) -> bool:
    if getattr(conn, "closed", True) or getattr(conn, "broken", False):
        return False
    try:
        conn.execute("SELECT 1")
        return True
    except Exception:
        return False


def close_pool() -> None:
    """Close all pooled Postgres connections on shutdown."""
    while True:
        try:
            conn = _pg_pool.get_nowait()
        except Empty:
            break
        try:
            conn.close()
        except Exception:
            pass


class _PgConnection:
    """Thin adapter so psycopg3 connections accept SQLite-style '?' placeholders."""

    def __init__(self, conn):
        self._conn = conn

    @staticmethod
    def _to_pg_sql(sql: str) -> str:
        return sql.replace("?", "%s")

    def execute(self, sql: str, params=()):
        return self._conn.execute(self._to_pg_sql(sql), params)

    def executemany(self, sql: str, seq_of_params):
        pg_sql = self._to_pg_sql(sql)
        with self._conn.cursor() as cur:
            cur.executemany(pg_sql, seq_of_params)


@contextmanager
def get_connection():
    """Yield a pooled database connection (Neon Postgres when DATABASE_URL is set, else SQLite)."""
    if DATABASE_URL:
        try:
            import psycopg  # noqa: F401
        except ImportError as exc:
            raise RuntimeError(
                "DATABASE_URL is set, but 'psycopg' is not installed. Run: pip install -r requirements.txt"
            ) from exc

        conn = None
        while conn is None:
            try:
                candidate = _pg_pool.get_nowait()
            except Empty:
                break
            if not _is_pg_connection_alive(candidate):
                try:
                    candidate.close()
                except Exception:
                    pass
                continue
            conn = candidate

        if conn is None:
            conn = _create_pg_connection()

        try:
            yield _PgConnection(conn)
            conn.commit()
        except Exception:
            try:
                conn.rollback()
            except Exception:
                pass
            try:
                conn.close()
            except Exception:
                pass
            conn = None
            raise
        finally:
            if conn is not None:
                if getattr(conn, "closed", True) or getattr(conn, "broken", False):
                    try:
                        conn.close()
                    except Exception:
                        pass
                else:
                    try:
                        _pg_pool.put_nowait(conn)
                    except Full:
                        conn.close()
        return

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=5.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout = 5000")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


_SCHEMA_STATEMENTS = (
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
        last_login_at TEXT NOT NULL,
        last_active_at TEXT,
        active_seconds INTEGER NOT NULL DEFAULT 0
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS submissions (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        url TEXT NOT NULL,
        shelf TEXT NOT NULL,
        type TEXT NOT NULL,
        pricing TEXT NOT NULL,
        note TEXT,
        thumbnail_url TEXT,
        submitted_by TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS pyqs (
        id TEXT PRIMARY KEY,
        code TEXT NOT NULL,
        subject TEXT NOT NULL,
        branch TEXT NOT NULL,
        semester INTEGER NOT NULL,
        years TEXT NOT NULL,
        url TEXT NOT NULL,
        college TEXT,
        status TEXT NOT NULL DEFAULT 'approved',
        submitted_by TEXT,
        updated_at TEXT NOT NULL
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS hidden_items (
        item_type TEXT NOT NULL,
        item_id TEXT NOT NULL,
        hidden_by TEXT,
        hidden_at TEXT NOT NULL,
        PRIMARY KEY (item_type, item_id)
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS user_saved (
        email TEXT PRIMARY KEY,
        saved_slugs TEXT NOT NULL DEFAULT '[]',
        saved_bookmarks TEXT NOT NULL DEFAULT '[]',
        updated_at TEXT NOT NULL
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS daily_active_users (
        day TEXT NOT NULL,
        email TEXT NOT NULL,
        active_seconds INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (day, email)
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS resource_reviews (
        id TEXT PRIMARY KEY,
        resource_slug TEXT NOT NULL,
        user_email TEXT NOT NULL,
        user_name TEXT NOT NULL,
        rating INTEGER NOT NULL,
        comment TEXT NOT NULL,
        created_at TEXT NOT NULL
    )
    """,
)


def init_db() -> None:
    """Create tables and import any existing JSON seed data once."""
    if not DATABASE_URL:
        legacy_db = DATA_DIR / "achievable.db"
        if legacy_db.exists() and not DB_PATH.exists():
            DATA_DIR.mkdir(parents=True, exist_ok=True)
            legacy_db.rename(DB_PATH)

    with get_connection() as conn:
        if not DATABASE_URL:
            conn.execute("PRAGMA journal_mode = WAL")
            conn.execute("PRAGMA synchronous = NORMAL")

        for stmt in _SCHEMA_STATEMENTS:
            conn.execute(stmt)

        _migrate_json_if_empty(conn)

        if DATABASE_URL:
            conn.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS university TEXT")
            conn.execute(
                "ALTER TABLE users ADD COLUMN IF NOT EXISTS failed_roll_attempts INTEGER NOT NULL DEFAULT 0"
            )
            conn.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS roll_locked_until TEXT")
            conn.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS last_active_at TEXT")
            conn.execute(
                "ALTER TABLE users ADD COLUMN IF NOT EXISTS active_seconds INTEGER NOT NULL DEFAULT 0"
            )
            conn.execute(
                "ALTER TABLE pyqs ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'approved'"
            )
            conn.execute("ALTER TABLE pyqs ADD COLUMN IF NOT EXISTS submitted_by TEXT")
            conn.execute("ALTER TABLE pyqs ADD COLUMN IF NOT EXISTS college TEXT")
            conn.execute("ALTER TABLE submissions ADD COLUMN IF NOT EXISTS thumbnail_url TEXT")
            conn.execute("ALTER TABLE submissions ADD COLUMN IF NOT EXISTS submitted_by TEXT")
            conn.execute(
                "ALTER TABLE daily_active_users ADD COLUMN IF NOT EXISTS active_seconds INTEGER NOT NULL DEFAULT 0"
            )
        else:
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
            if "last_active_at" not in existing_cols:
                conn.execute("ALTER TABLE users ADD COLUMN last_active_at TEXT")
            if "active_seconds" not in existing_cols:
                conn.execute(
                    "ALTER TABLE users ADD COLUMN active_seconds INTEGER NOT NULL DEFAULT 0"
                )
            pyq_cols = {
                row["name"]
                for row in conn.execute("PRAGMA table_info(pyqs)").fetchall()
            }
            if "status" not in pyq_cols:
                conn.execute(
                    "ALTER TABLE pyqs ADD COLUMN status TEXT NOT NULL DEFAULT 'approved'"
                )
            if "submitted_by" not in pyq_cols:
                conn.execute("ALTER TABLE pyqs ADD COLUMN submitted_by TEXT")
            if "college" not in pyq_cols:
                conn.execute("ALTER TABLE pyqs ADD COLUMN college TEXT")
            sub_cols = {
                row["name"]
                for row in conn.execute("PRAGMA table_info(submissions)").fetchall()
            }
            if "thumbnail_url" not in sub_cols:
                conn.execute("ALTER TABLE submissions ADD COLUMN thumbnail_url TEXT")
            if "submitted_by" not in sub_cols:
                conn.execute("ALTER TABLE submissions ADD COLUMN submitted_by TEXT")
            dau_cols = {
                row["name"]
                for row in conn.execute("PRAGMA table_info(daily_active_users)").fetchall()
            }
            if "active_seconds" not in dau_cols:
                conn.execute(
                    "ALTER TABLE daily_active_users ADD COLUMN active_seconds INTEGER NOT NULL DEFAULT 0"
                )

        conn.execute("DROP INDEX IF EXISTS idx_users_roll_number_unique")

    try:
        with get_connection() as idx_conn:
            idx_conn.execute(
                """
                CREATE UNIQUE INDEX IF NOT EXISTS idx_users_univ_roll_unique
                ON users (LOWER(COALESCE(university, 'MAKAUT')), UPPER(roll_number))
                WHERE roll_number IS NOT NULL AND roll_number != ''
                """
            )
            if DATABASE_URL:
                idx_conn.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")
                idx_conn.execute(
                    """
                    CREATE INDEX IF NOT EXISTS idx_pyqs_search_trgm
                    ON pyqs USING gin (
                        (LOWER(COALESCE(code, '') || ' ' || COALESCE(subject, '') || ' ' || COALESCE(college, ''))) gin_trgm_ops
                    )
                    """
                )
                idx_conn.execute(
                    """
                    CREATE INDEX IF NOT EXISTS idx_submissions_search_trgm
                    ON submissions USING gin (
                        (LOWER(COALESCE(title, '') || ' ' || COALESCE(note, '') || ' ' || COALESCE(shelf, ''))) gin_trgm_ops
                    )
                    """
                )
    except Exception:
        pass


def _load_json(path: Path) -> list[dict]:
    if not path.exists():
        return []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except Exception:
        return []


def _migrate_json_if_empty(conn) -> None:
    if conn.execute("SELECT COUNT(*) AS cnt FROM users").fetchone()["cnt"] == 0:
        for u in _load_json(DATA_DIR / "users.json"):
            conn.execute(
                """
                INSERT INTO users (
                    id, email, name, image, college, program_type, branch,
                    roll_number, verification_status, login_count,
                    first_login_at, last_login_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (id) DO NOTHING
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

    if conn.execute("SELECT COUNT(*) AS cnt FROM submissions").fetchone()["cnt"] == 0:
        for s in _load_json(DATA_DIR / "submissions.json"):
            conn.execute(
                """
                INSERT INTO submissions (
                    id, title, url, shelf, type, pricing, note, status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (id) DO NOTHING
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

    if conn.execute("SELECT COUNT(*) AS cnt FROM pyqs").fetchone()["cnt"] == 0:
        for p in _load_json(DATA_DIR / "pyqs.json"):
            conn.execute(
                """
                INSERT INTO pyqs (
                    id, code, subject, branch, semester, years, url, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (id) DO NOTHING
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
