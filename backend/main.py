from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
import re
import secrets
from urllib.parse import unquote, urlparse

import httpx
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from auth import get_current_user, require_owner, require_user, router as auth_router
from config import FRONTEND_URL, is_google_auth_configured
from db import get_connection, init_db


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


is_prod = FRONTEND_URL.startswith("https://")
app = FastAPI(
    title="CampusHive API",
    version="1.0.0",
    lifespan=lifespan,
    docs_url=None if is_prod else "/docs",
    redoc_url=None if is_prod else "/redoc",
    openapi_url=None if is_prod else "/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)


# ---------- Row formatters ----------

def _row_to_user(row) -> dict:
    return {
        "id": row["id"],
        "email": row["email"],
        "name": row["name"],
        "image": row["image"],
        "university": row["university"],
        "college": row["college"],
        "programType": row["program_type"],
        "branch": row["branch"],
        "rollNumber": row["roll_number"],
        "verificationStatus": row["verification_status"],
        "loginCount": row["login_count"],
        "firstLoginAt": row["first_login_at"],
        "lastLoginAt": row["last_login_at"],
    }


def _row_to_submission(row) -> dict:
    raw_url = row["url"] or ""
    safe_url = raw_url if _is_safe_http_url(raw_url) else "#"
    return {
        "id": row["id"],
        "title": row["title"],
        "url": safe_url,
        "shelf": row["shelf"],
        "type": row["type"],
        "pricing": row["pricing"],
        "note": row["note"],
        "status": row["status"],
        "createdAt": row["created_at"],
    }


def _row_to_pyq(row) -> dict:
    raw_url = row["url"] or ""
    safe_url = raw_url if _is_safe_http_url(raw_url) else "#"
    return {
        "id": row["id"],
        "code": row["code"],
        "subject": row["subject"],
        "branch": row["branch"],
        "semester": row["semester"],
        "years": row["years"],
        "url": safe_url,
        "updatedAt": row["updated_at"],
    }


# ---------- Schemas ----------

class VerifyHitRequest(BaseModel):
    university: str = "MAKAUT"
    college: str = "HIT Haldia"
    programType: str = "B.Tech (MAKAUT)"
    branch: str = "CSE"
    rollNumber: str = ""


class UpdateUserStatusRequest(BaseModel):
    id: str
    verificationStatus: str


class CreateSubmissionRequest(BaseModel):
    title: str
    url: str
    shelf: str = "dsa"
    type: str = "Course"
    pricing: str = "Free"
    note: str = ""


class UpdateSubmissionStatusRequest(BaseModel):
    id: str
    status: str


class PyqRequest(BaseModel):
    action: str | None = None
    code: str | None = None
    subject: str | None = None
    url: str | None = None
    branch: str = "CSE"
    semester: int = 1
    years: str = "2025"


# ---------- Health ----------

@app.get("/api/health")
def health():
    return {
        "ok": True,
        "googleAuthConfigured": is_google_auth_configured(),
    }


# ---------- Users ----------

def _validate_university_roll(
    university: str, college: str, roll_number: str
) -> tuple[bool, str, str | None]:
    normalized = roll_number.strip().upper()
    if not normalized:
        return False, normalized, "Incorrect Credential"

    if not re.match(r"^\d{6,16}$", normalized):
        return False, normalized, "Incorrect Credential"

    is_makaut = "makaut" in university.lower()
    is_hit = "hit" in college.lower() or "haldia institute" in college.lower()
    if is_makaut:
        if not re.match(r"^\d{11}$", normalized):
            return False, normalized, "Incorrect Credential"
        if is_hit and not normalized.startswith("103"):
            return False, normalized, "Incorrect Credential"

    return True, normalized, None


@app.get("/api/users")
def list_or_me_users(me: str | None = Query(default=None), current_user: dict | None = Depends(get_current_user)):
    if me == "1":
        if not current_user:
            return {"user": None}
        with get_connection() as conn:
            row = conn.execute(
                "SELECT * FROM users WHERE LOWER(email) = LOWER(?)",
                (current_user["email"],),
            ).fetchone()
        return {"user": _row_to_user(row) if row else None}

    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized.")
    # Reuse owner check
    from config import is_owner_email
    if not is_owner_email(current_user["email"]):
        raise HTTPException(status_code=403, detail="Forbidden.")

    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM users ORDER BY last_login_at DESC"
        ).fetchall()
    return {"users": [_row_to_user(r) for r in rows]}


MAX_ROLL_ATTEMPTS = 5
ROLL_LOCKOUT_SECONDS = 120


def _is_safe_http_url(url: str) -> bool:
    try:
        parsed = urlparse(url.strip())
        return parsed.scheme in ("http", "https") and bool(parsed.netloc)
    except Exception:
        return False


def _record_failed_roll_attempt(conn, existing_row, now: datetime) -> None:
    attempts = int(existing_row["failed_roll_attempts"] or 0) + 1
    if attempts >= MAX_ROLL_ATTEMPTS:
        locked_until = (now + timedelta(seconds=ROLL_LOCKOUT_SECONDS)).isoformat()
        conn.execute(
            """
            UPDATE users
            SET failed_roll_attempts = ?, roll_locked_until = ?
            WHERE id = ?
            """,
            (attempts, locked_until, existing_row["id"]),
        )
        conn.commit()
        raise HTTPException(
            status_code=429,
            detail="Too many failed attempts. Blocked for 2 minutes.",
        )

    conn.execute(
        "UPDATE users SET failed_roll_attempts = ? WHERE id = ?",
        (attempts, existing_row["id"]),
    )
    conn.commit()


@app.post("/api/users")
def verify_student(payload: VerifyHitRequest, current_user: dict = Depends(require_user)):
    university = payload.university.strip()[:100]
    college = payload.college.strip()[:120]
    if not university or not college:
        raise HTTPException(
            status_code=400, detail="University name and college name are required."
        )

    now = datetime.now(timezone.utc)

    with get_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM users WHERE LOWER(email) = LOWER(?)",
            (current_user["email"],),
        ).fetchone()
        if not existing:
            raise HTTPException(
                status_code=400, detail="User record not found. Please sign in again."
            )
        if existing["verification_status"] == "blocked":
            raise HTTPException(
                status_code=403, detail="This account has been blocked by admin."
            )
        if existing["verification_status"] == "verified":
            raise HTTPException(
                status_code=400, detail="Your roll number is already verified."
            )

        locked_until_raw = existing["roll_locked_until"]
        if locked_until_raw:
            try:
                locked_until = datetime.fromisoformat(locked_until_raw)
                if locked_until.tzinfo is None:
                    locked_until = locked_until.replace(tzinfo=timezone.utc)
                if now < locked_until:
                    remaining = max(1, int((locked_until - now).total_seconds()))
                    raise HTTPException(
                        status_code=429,
                        detail=f"Too many failed attempts. Try again in {remaining}s.",
                    )
                conn.execute(
                    "UPDATE users SET failed_roll_attempts = 0, roll_locked_until = NULL WHERE id = ?",
                    (existing["id"],),
                )
                existing = conn.execute(
                    "SELECT * FROM users WHERE id = ?", (existing["id"],)
                ).fetchone()
            except HTTPException:
                raise
            except ValueError:
                pass

        valid, normalized, err = _validate_university_roll(
            university, college, payload.rollNumber
        )
        if not valid:
            _record_failed_roll_attempt(conn, existing, now)
            raise HTTPException(status_code=400, detail=err)

        duplicate = conn.execute(
            """
            SELECT id FROM users
            WHERE LOWER(COALESCE(university, 'MAKAUT')) = LOWER(?)
              AND UPPER(roll_number) = ?
              AND LOWER(email) != LOWER(?)
            """,
            (university, normalized, current_user["email"]),
        ).fetchone()
        if duplicate:
            _record_failed_roll_attempt(conn, existing, now)
            raise HTTPException(
                status_code=400,
                detail=f"This university roll number is already registered under {university}.",
            )

        conn.execute(
            """
            UPDATE users
            SET university = ?,
                college = ?,
                program_type = ?,
                branch = ?,
                roll_number = ?,
                verification_status = 'verified',
                failed_roll_attempts = 0,
                roll_locked_until = NULL
            WHERE id = ?
            """,
            (
                university,
                college,
                payload.programType.strip()[:40],
                (payload.branch.strip() or "CSE")[:40],
                normalized,
                existing["id"],
            ),
        )
        updated = conn.execute("SELECT * FROM users WHERE id = ?", (existing["id"],)).fetchone()

    return {"user": _row_to_user(updated)}


@app.patch("/api/users")
def update_user_status(payload: UpdateUserStatusRequest, _: dict = Depends(require_owner)):
    if not payload.id.strip() or payload.verificationStatus not in ("unverified", "verified", "blocked"):
        raise HTTPException(status_code=400, detail="Valid user id and status are required.")

    with get_connection() as conn:
        existing = conn.execute("SELECT id FROM users WHERE id = ?", (payload.id.strip(),)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="User not found.")

        conn.execute(
            "UPDATE users SET verification_status = ? WHERE id = ?",
            (payload.verificationStatus, payload.id.strip()),
        )
        updated = conn.execute("SELECT * FROM users WHERE id = ?", (payload.id.strip(),)).fetchone()

    return {"user": _row_to_user(updated)}


@app.delete("/api/users")
def delete_user(id: str = Query(..., min_length=1), _: dict = Depends(require_owner)):
    user_id = id.strip()
    with get_connection() as conn:
        existing = conn.execute("SELECT id FROM users WHERE id = ?", (user_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="User not found.")
        conn.execute("DELETE FROM users WHERE id = ?", (user_id,))

    return {"ok": True, "deletedId": user_id}


# ---------- Submissions ----------

@app.get("/api/submissions")
def list_submissions(current_user: dict = Depends(require_user)):
    with get_connection() as conn:
        if current_user.get("isOwner"):
            rows = conn.execute(
                "SELECT * FROM submissions ORDER BY created_at DESC"
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM submissions WHERE status = 'approved' ORDER BY created_at DESC"
            ).fetchall()
    return {"submissions": [_row_to_submission(r) for r in rows]}


_SUBMISSION_WINDOW_SECONDS = 60
_SUBMISSION_MAX_PER_WINDOW = 5
_submission_timestamps: dict[str, list[float]] = {}


@app.post("/api/submissions", status_code=201)
def create_submission(
    payload: CreateSubmissionRequest,
    current_user: dict = Depends(require_user),
):
    now_ts = datetime.now(timezone.utc).timestamp()
    email_key = current_user["email"].lower()
    recent = [
        ts
        for ts in _submission_timestamps.get(email_key, [])
        if now_ts - ts < _SUBMISSION_WINDOW_SECONDS
    ]
    if len(recent) >= _SUBMISSION_MAX_PER_WINDOW:
        raise HTTPException(
            status_code=429,
            detail="Too many submissions. Please wait a minute before submitting again.",
        )
    recent.append(now_ts)
    _submission_timestamps[email_key] = recent

    title = payload.title.strip()[:160]
    url = payload.url.strip()[:500]
    if not title or not url:
        raise HTTPException(status_code=400, detail="Title and URL are required.")
    if not _is_safe_http_url(url):
        raise HTTPException(
            status_code=400, detail="URL must start with http:// or https://."
        )

    sub_id = f"{int(datetime.now(timezone.utc).timestamp() * 1000)}-{secrets.token_hex(3)}"
    created_at = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO submissions (id, title, url, shelf, type, pricing, note, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)
            """,
            (
                sub_id,
                title,
                url,
                (payload.shelf.strip() or "dsa")[:40],
                (payload.type.strip() or "Course")[:40],
                (payload.pricing.strip() or "Free")[:40],
                payload.note.strip()[:500],
                created_at,
            ),
        )
        created = conn.execute("SELECT * FROM submissions WHERE id = ?", (sub_id,)).fetchone()

    return {"submission": _row_to_submission(created)}


@app.patch("/api/submissions")
def update_submission_status(payload: UpdateSubmissionStatusRequest, _: dict = Depends(require_owner)):
    if not payload.id.strip() or payload.status not in ("pending", "approved", "rejected"):
        raise HTTPException(status_code=400, detail="Valid id and status are required.")

    with get_connection() as conn:
        existing = conn.execute("SELECT id FROM submissions WHERE id = ?", (payload.id.strip(),)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Submission not found.")

        conn.execute(
            "UPDATE submissions SET status = ? WHERE id = ?",
            (payload.status, payload.id.strip()),
        )
        updated = conn.execute("SELECT * FROM submissions WHERE id = ?", (payload.id.strip(),)).fetchone()

    return {"submission": _row_to_submission(updated)}


# ---------- PYQs ----------

HIT_SOURCE_PAGES = [
    ("https://hitcse.in/2025-26/", "2025 – 2026"),
    ("https://hitcse.in/2024-25/", "2024 – 2025"),
    ("https://hitcse.in/2023-24/", "2023 – 2024"),
]


def _infer_semester(filename: str) -> int:
    m = re.search(
        r"(?:sem|semester)[^0-9]*([1-8])|([1-8])(?:st|nd|rd|th)[^a-z]*sem|([3-8])0[1-9]",
        filename,
        re.IGNORECASE,
    )
    if not m:
        return 5
    for group in m.groups():
        if group:
            return int(group)
    return 5


_SYNC_COOLDOWN_SECONDS = 15
_last_sync_by_user: dict[str, float] = {}


@app.get("/api/pyqs")
def list_pyqs(_: dict = Depends(require_user)):
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM pyqs ORDER BY updated_at DESC").fetchall()
    return {
        "papers": [_row_to_pyq(r) for r in rows],
        "lastSyncedAt": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/pyqs")
async def create_or_sync_pyq(
    payload: PyqRequest,
    current_user: dict = Depends(require_user),
):
    if (
        not current_user.get("isOwner")
        and current_user.get("verificationStatus") != "verified"
    ):
        raise HTTPException(
            status_code=403,
            detail="Verify your student account before adding or syncing PYQs.",
        )

    if payload.action == "sync":
        now_ts = datetime.now(timezone.utc).timestamp()
        email_key = current_user["email"].lower()
        last_ts = _last_sync_by_user.get(email_key, 0.0)
        if now_ts - last_ts < _SYNC_COOLDOWN_SECONDS:
            raise HTTPException(
                status_code=429,
                detail="Please wait a few seconds before syncing again.",
            )
        _last_sync_by_user[email_key] = now_ts
        with get_connection() as conn:
            existing_urls = {
                r["url"] for r in conn.execute("SELECT url FROM pyqs").fetchall()
            }

        discovered: list[dict] = []
        reachable = False
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

        async with httpx.AsyncClient(timeout=6.0) as client:
            for source_url, years in HIT_SOURCE_PAGES:
                try:
                    res = await client.get(source_url)
                    if res.status_code != 200:
                        continue
                    reachable = True
                    matches = re.findall(
                        r'href="(https://hitcse\.in/wp-content/uploads/[^"]+\.pdf)"',
                        res.text,
                        re.IGNORECASE,
                    )
                    for pdf_url in matches:
                        if pdf_url in existing_urls or re.search(r"m\.?tech", pdf_url, re.IGNORECASE):
                            continue
                        existing_urls.add(pdf_url)
                        filename = unquote(pdf_url.split("/")[-1] or "HIT-PYQ.pdf")
                        clean_name = re.sub(r"[-_]+", " ", re.sub(r"\.pdf$", "", filename, flags=re.IGNORECASE))
                        sem = _infer_semester(filename)
                        branch = "ECE" if re.search(r"ece", filename, re.IGNORECASE) else "CSE"
                        discovered.append(
                            {
                                "id": f"hit-sync-{int(datetime.now(timezone.utc).timestamp() * 1000)}-{len(discovered)}",
                                "code": f"HIT-SEM{sem}",
                                "subject": f"{clean_name} ({years})",
                                "branch": branch,
                                "semester": sem,
                                "years": years,
                                "url": pdf_url,
                                "updated_at": today,
                            }
                        )
                except Exception:
                    continue

        if discovered:
            with get_connection() as conn:
                conn.executemany(
                    """
                    INSERT INTO pyqs (id, code, subject, branch, semester, years, url, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    [
                        (
                            item["id"],
                            item["code"],
                            item["subject"],
                            item["branch"],
                            item["semester"],
                            item["years"],
                            item["url"],
                            item["updated_at"],
                        )
                        for item in discovered
                    ],
                )

        with get_connection() as conn:
            all_rows = conn.execute("SELECT * FROM pyqs ORDER BY updated_at DESC").fetchall()

        return {
            "synced": True,
            "hitReachable": reachable,
            "added": len(discovered),
            "count": len(all_rows),
            "papers": [_row_to_pyq(r) for r in all_rows],
            "checkedAt": datetime.now(timezone.utc).isoformat(),
        }

    code = (payload.code or "").strip()[:30]
    subject = (payload.subject or "").strip()[:160]
    url = (payload.url or "").strip()[:500]
    if not code or not subject or not url:
        raise HTTPException(status_code=400, detail="Subject code, name, and URL are required.")
    if not _is_safe_http_url(url):
        raise HTTPException(
            status_code=400, detail="PYQ URL must start with http:// or https://."
        )

    paper_id = f"{int(datetime.now(timezone.utc).timestamp() * 1000)}"
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO pyqs (id, code, subject, branch, semester, years, url, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (paper_id, code, subject, payload.branch, payload.semester, payload.years.strip() or "2025", url, today),
        )
        created = conn.execute("SELECT * FROM pyqs WHERE id = ?", (paper_id,)).fetchone()

    return {"paper": _row_to_pyq(created)}


# ---------- GitHub Good First Issues ----------

FALLBACK_ISSUES = [
    {
        "id": 1,
        "title": "Explore beginner-friendly issues on Good First Issue",
        "repo": "goodfirstissue.dev",
        "url": "https://goodfirstissue.dev",
        "labels": ["good first issue"],
    },
    {
        "id": 2,
        "title": "Make your first open-source PR with First Contributions",
        "repo": "firstcontributions/first-contributions",
        "url": "https://github.com/firstcontributions/first-contributions",
        "labels": ["beginner"],
    },
]


_ISSUES_CACHE_TTL_SECONDS = 1800
_issues_cache: dict[str, object] = {"expires_at": 0.0, "payload": None}


@app.get("/api/issues")
async def list_issues(_: dict = Depends(require_user)):
    now_ts = datetime.now(timezone.utc).timestamp()
    cached_payload = _issues_cache.get("payload")
    if cached_payload is not None and now_ts < float(_issues_cache.get("expires_at", 0.0)):
        return cached_payload

    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            res = await client.get(
                'https://api.github.com/search/issues?q=label:"good+first+issue"+state:open+is:issue&sort=updated&order=desc&per_page=6',
                headers={
                    "Accept": "application/vnd.github+json",
                    "User-Agent": "CampusHive-Student-Portal",
                },
            )
            res.raise_for_status()
            items = res.json().get("items", [])
            issues = [
                {
                    "id": item["id"],
                    "title": item["title"],
                    "repo": item["repository_url"].replace("https://api.github.com/repos/", ""),
                    "url": item["html_url"],
                    "labels": [l["name"] for l in (item.get("labels") or [])[:3]],
                }
                for item in items
            ]
            result = {"live": True, "issues": issues or FALLBACK_ISSUES}
            _issues_cache["payload"] = result
            _issues_cache["expires_at"] = now_ts + _ISSUES_CACHE_TTL_SECONDS
            return result
    except Exception:
        return {"live": False, "issues": FALLBACK_ISSUES}
