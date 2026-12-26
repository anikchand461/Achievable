import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
import re
import secrets
import smtplib
from urllib.parse import unquote, urlparse

import httpx
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from auth import get_current_user, require_owner, require_user, router as auth_router
from config import (
    FEEDBACK_TO_EMAIL,
    FRONTEND_URL,
    RESEND_API_KEY,
    RESEND_FROM_EMAIL,
    SMTP_HOST,
    SMTP_PASS,
    SMTP_PORT,
    SMTP_USER,
    is_google_auth_configured,
    is_owner_email,
)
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
        "lastActiveAt": row["last_active_at"] if "last_active_at" in row.keys() else None,
        "activeSeconds": int(row["active_seconds"] or 0) if "active_seconds" in row.keys() else 0,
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

    is_makaut = "makaut" in university.lower()
    is_hit = "hit" in college.lower() or "haldia institute" in college.lower()
    if not (is_makaut and is_hit):
        return (
            False,
            normalized,
            "Your college is not yet registered. Request it in the Feedback section!",
        )

    if not re.match(r"^103\d{8}$", normalized):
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
        existing = conn.execute("SELECT id, email FROM users WHERE id = ?", (payload.id.strip(),)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="User not found.")
        if payload.verificationStatus == "blocked" and is_owner_email(existing["email"]):
            raise HTTPException(status_code=400, detail="Cannot block the owner account.")

        conn.execute(
            "UPDATE users SET verification_status = ? WHERE id = ?",
            (payload.verificationStatus, payload.id.strip()),
        )
        updated = conn.execute("SELECT * FROM users WHERE id = ?", (payload.id.strip(),)).fetchone()

    return {"user": _row_to_user(updated)}


class HeartbeatRequest(BaseModel):
    seconds: int = 0


@app.post("/api/users/heartbeat")
def record_heartbeat(payload: HeartbeatRequest, current_user: dict = Depends(require_user)):
    delta = max(0, min(int(payload.seconds), 120))
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute(
            """
            UPDATE users
            SET last_active_at = ?,
                active_seconds = COALESCE(active_seconds, 0) + ?
            WHERE LOWER(email) = LOWER(?)
            """,
            (now, delta, current_user["email"]),
        )
    return {"ok": True}


class FeedbackRequest(BaseModel):
    category: str = "General feedback"
    message: str


_FEEDBACK_WINDOW_SECONDS = 60
_FEEDBACK_MAX_PER_WINDOW = 3
_feedback_timestamps: dict[str, list[float]] = {}


def _send_feedback_email(sender_email: str, sender_name: str, category: str, message: str) -> None:
    subject = f"[CampusHive Feedback] {category}"
    body = (
        f"From: {sender_name} ({sender_email})\n"
        f"Category: {category}\n\n"
        f"{message}\n"
    )
    if RESEND_API_KEY:
        res = httpx.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {RESEND_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "from": RESEND_FROM_EMAIL,
                "to": [FEEDBACK_TO_EMAIL],
                "reply_to": sender_email,
                "subject": subject,
                "text": body,
            },
            timeout=10.0,
        )
        if res.status_code not in (200, 201):
            raise RuntimeError(f"Resend API error {res.status_code}: {res.text[:200]}")
        return

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = SMTP_USER
    msg["To"] = FEEDBACK_TO_EMAIL
    msg["Reply-To"] = sender_email
    msg.set_content(body)
    if SMTP_PORT == 465:
        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=10) as server:
            server.login(SMTP_USER, SMTP_PASS)
            server.send_message(msg)
    else:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASS)
            server.send_message(msg)


@app.post("/api/feedback")
def submit_feedback(payload: FeedbackRequest, current_user: dict = Depends(require_user)):
    has_resend = bool(RESEND_API_KEY and FEEDBACK_TO_EMAIL)
    has_smtp = bool(SMTP_USER and SMTP_PASS and FEEDBACK_TO_EMAIL)
    if not has_resend and not has_smtp:
        raise HTTPException(
            status_code=503,
            detail="Feedback email delivery is not configured on the server yet.",
        )

    now_ts = datetime.now(timezone.utc).timestamp()
    email_key = current_user["email"].lower()
    recent = [
        ts
        for ts in _feedback_timestamps.get(email_key, [])
        if now_ts - ts < _FEEDBACK_WINDOW_SECONDS
    ]
    if len(recent) >= _FEEDBACK_MAX_PER_WINDOW:
        raise HTTPException(
            status_code=429,
            detail="Too many feedback messages. Please wait a minute.",
        )

    category = payload.category.strip()[:60] or "General feedback"
    message = payload.message.strip()[:2000]
    if len(message) < 5:
        raise HTTPException(status_code=400, detail="Please enter at least 5 characters.")

    try:
        _send_feedback_email(
            sender_email=current_user["email"],
            sender_name=current_user.get("name") or current_user["email"],
            category=category,
            message=message,
        )
    except Exception as exc:
        print("Feedback delivery error:", repr(exc), flush=True)
        raise HTTPException(
            status_code=502,
            detail="Could not deliver feedback email right now.",
        ) from exc

    recent.append(now_ts)
    _feedback_timestamps[email_key] = recent
    return {"ok": True}


@app.delete("/api/users")
def delete_user(id: str = Query(..., min_length=1), _: dict = Depends(require_owner)):
    user_id = id.strip()
    with get_connection() as conn:
        existing = conn.execute("SELECT id, email FROM users WHERE id = ?", (user_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="User not found.")
        if is_owner_email(existing["email"]):
            raise HTTPException(status_code=400, detail="Cannot delete the owner account.")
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


@app.delete("/api/submissions")
def delete_submission(id: str = Query(..., min_length=1), _: dict = Depends(require_owner)):
    sub_id = id.strip()
    with get_connection() as conn:
        existing = conn.execute("SELECT id FROM submissions WHERE id = ?", (sub_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Submission not found.")
        conn.execute("DELETE FROM submissions WHERE id = ?", (sub_id,))

    return {"ok": True, "deletedId": sub_id}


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


_HACKATHONS_CACHE_TTL_SECONDS = 3600
_hackathons_cache: dict[str, object] = {"expires_at": 0.0, "payload": None}


def _parse_devpost_deadline(dates_str: str) -> tuple[str, str]:
    """Extract an approximate ISO deadline from Devpost submission_period_dates."""
    raw = (dates_str or "").strip()
    if not raw:
        future = (datetime.now(timezone.utc) + timedelta(days=21)).strftime("%Y-%m-%dT23:59:59Z")
        return future, "Open now"
    # Typical formats: "Dec 15, 2026 - Jan 20, 2027" or "Jan 10 - 12, 2027"
    parts = [p.strip() for p in raw.split("-") if p.strip()]
    end_part = parts[-1] if parts else raw
    year_match = re.search(r"\b(20\d{2})\b", raw)
    year = year_match.group(1) if year_match else str(datetime.now(timezone.utc).year)
    if not re.search(r"\b20\d{2}\b", end_part):
        end_part = f"{end_part}, {year}"
    for fmt in ("%b %d, %Y", "%B %d, %Y"):
        try:
            dt = datetime.strptime(end_part, fmt).replace(
                hour=23, minute=59, second=59, tzinfo=timezone.utc
            )
            return dt.strftime("%Y-%m-%dT%H:%M:%SZ"), end_part
        except ValueError:
            continue
    future = (datetime.now(timezone.utc) + timedelta(days=21)).strftime("%Y-%m-%dT23:59:59Z")
    return future, raw[:40]


async def _fetch_devpost_hackathons(client: httpx.AsyncClient) -> list[dict]:
    try:
        res = await client.get(
            "https://devpost.com/api/hackathons?status[]=open&status[]=upcoming&order_by=deadline",
            headers={"User-Agent": "CampusHive-App", "Accept": "application/json"},
        )
        if res.status_code != 200:
            return []
        items = []
        for item in (res.json().get("hackathons") or [])[:10]:
            url = str(item.get("url") or "")
            if not _is_safe_http_url(url):
                continue
            loc = str((item.get("displayed_location") or {}).get("location") or "Online")
            loc_lower = loc.lower()
            if "online" in loc_lower or not loc.strip():
                mode, region = "Online", "Online"
            elif "india" in loc_lower:
                mode, region = "In-person", "India"
            else:
                mode = "In-person"
                region = (
                    "Asia-Pacific"
                    if any(k in loc_lower for k in ("singapore", "japan", "australia", "asia"))
                    else "USA"
                )
            deadline_iso, deadline_label = _parse_devpost_deadline(
                str(item.get("submission_period_dates") or "")
            )
            themes = [
                str(t.get("name"))
                for t in (item.get("themes") or [])[:3]
                if isinstance(t, dict) and t.get("name")
            ]
            prize_raw = str(item.get("prize_amount") or "").strip()
            prize = re.sub(r"<[^>]+>", "", prize_raw) or "Prizes & Swag"
            items.append(
                {
                    "id": f"dp-{item.get('id')}",
                    "title": str(item.get("title") or "Hackathon"),
                    "organizer": str(item.get("organization_name") or "Devpost"),
                    "mode": mode,
                    "region": region,
                    "location": loc,
                    "deadlineIso": deadline_iso,
                    "deadlineLabel": deadline_label,
                    "prizePool": prize,
                    "url": url,
                    "tags": themes or ["Open", "Devpost"],
                }
            )
        return items
    except Exception:
        return []


async def _fetch_devfolio_hackathons(client: httpx.AsyncClient) -> list[dict]:
    try:
        res = await client.get(
            "https://api.devfolio.co/api/hackathons?filter=application_open&page=1&limit=10",
            headers={"User-Agent": "CampusHive-App", "Accept": "application/json"},
        )
        if res.status_code != 200:
            return []
        items = []
        for item in (res.json().get("result") or [])[:10]:
            slug = str(item.get("slug") or "").strip()
            if not slug:
                continue
            url = f"https://{slug}.devfolio.co/"
            is_online = bool(item.get("is_online"))
            city = str(item.get("city") or "").strip()
            country = str(item.get("country") or "").strip()
            loc = "Online" if is_online else (", ".join(p for p in (city, country) if p) or "India")
            region = "Online" if is_online else ("India" if "india" in loc.lower() or not country else "Asia-Pacific")
            ends_at = str(item.get("ends_at") or item.get("starts_at") or "")
            if not ends_at:
                ends_at = (datetime.now(timezone.utc) + timedelta(days=21)).strftime("%Y-%m-%dT23:59:59Z")
            items.append(
                {
                    "id": f"df-{item.get('uuid') or slug}",
                    "title": str(item.get("name") or slug),
                    "organizer": "Devfolio",
                    "mode": "Online" if is_online else "In-person",
                    "region": region,
                    "location": loc,
                    "deadlineIso": ends_at,
                    "deadlineLabel": ends_at[:10],
                    "prizePool": "Prizes & Swag",
                    "url": url,
                    "tags": ["Devfolio", "Open"],
                }
            )
        return items
    except Exception:
        return []


async def _fetch_unstop_hackathons(client: httpx.AsyncClient) -> list[dict]:
    try:
        res = await client.get(
            "https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&per_page=10&oppstatus=open",
            headers={"User-Agent": "CampusHive-App", "Accept": "application/json"},
        )
        if res.status_code != 200:
            return []
        raw_list = ((res.json().get("data") or {}).get("data") or [])[:10]
        items = []
        for item in raw_list:
            url = str(item.get("seo_url") or "")
            if not _is_safe_http_url(url):
                continue
            region_raw = str(item.get("region") or "").lower()
            is_online = region_raw == "online"
            org = str((item.get("organisation") or {}).get("name") or "Unstop")
            end_dt = str(
                (item.get("regnRequirements") or {}).get("end_regn_dt")
                or item.get("end_date")
                or ""
            )
            if not end_dt:
                end_dt = (datetime.now(timezone.utc) + timedelta(days=14)).strftime("%Y-%m-%dT23:59:59Z")
            items.append(
                {
                    "id": f"us-{item.get('id')}",
                    "title": str(item.get("title") or "Hackathon"),
                    "organizer": org,
                    "mode": "Online" if is_online else "In-person",
                    "region": "Online" if is_online else "India",
                    "location": "Online" if is_online else "India",
                    "deadlineIso": end_dt,
                    "deadlineLabel": end_dt[:10],
                    "prizePool": "Prizes & Swag",
                    "url": url,
                    "tags": ["Unstop", "India"],
                }
            )
        return items
    except Exception:
        return []


@app.get("/api/hackathons")
async def list_hackathons(_: dict = Depends(require_user)):
    now_ts = datetime.now(timezone.utc).timestamp()
    cached_payload = _hackathons_cache.get("payload")
    if cached_payload is not None and now_ts < float(_hackathons_cache.get("expires_at", 0.0)):
        return cached_payload

    async with httpx.AsyncClient(timeout=5.0) as client:
        dp, df, us = await asyncio.gather(
            _fetch_devpost_hackathons(client),
            _fetch_devfolio_hackathons(client),
            _fetch_unstop_hackathons(client),
        )

    merged: list[dict] = []
    seen_urls: set[str] = set()
    for item in (*df, *us, *dp):
        key = item["url"].lower()
        if key not in seen_urls:
            seen_urls.add(key)
            merged.append(item)

    if not merged:
        return {"live": False, "hackathons": []}

    result = {
        "live": True,
        "hackathons": merged,
        "syncedAt": datetime.now(timezone.utc).isoformat(),
    }
    _hackathons_cache["payload"] = result
    _hackathons_cache["expires_at"] = now_ts + _HACKATHONS_CACHE_TTL_SECONDS
    return result


# ---------- Live Developer Tech News Feed ----------

_NEWS_CACHE_TTL_SECONDS = 10800  # 3 hours
_news_cache: dict[str, object] = {"expires_at": 0.0, "payload": None}


def _extract_domain(url: str) -> str:
    try:
        return urlparse(url).netloc.replace("www.", "") or "web"
    except Exception:
        return "web"


async def _fetch_hn_news(client: httpx.AsyncClient) -> list[dict]:
    try:
        res = await client.get("https://hacker-news.firebaseio.com/v0/topstories.json")
        if res.status_code != 200:
            return []
        ids = (res.json() or [])[:10]
        raw_items = await asyncio.gather(
            *(client.get(f"https://hacker-news.firebaseio.com/v0/item/{i}.json") for i in ids),
            return_exceptions=True,
        )
        items = []
        for r in raw_items:
            if isinstance(r, Exception) or getattr(r, "status_code", 0) != 200:
                continue
            d = r.json() or {}
            url = str(d.get("url") or f"https://news.ycombinator.com/item?id={d.get('id')}")
            if not _is_safe_http_url(url):
                continue
            ts = d.get("time")
            published_at = (
                datetime.fromtimestamp(int(ts), tz=timezone.utc).isoformat()
                if isinstance(ts, (int, float))
                else datetime.now(timezone.utc).isoformat()
            )
            items.append(
                {
                    "id": f"hn-{d.get('id')}",
                    "title": str(d.get("title") or "Hacker News Story"),
                    "url": url,
                    "source": "Hacker News",
                    "domain": _extract_domain(url),
                    "score": int(d.get("score") or 0),
                    "commentsCount": int(d.get("descendants") or 0),
                    "tags": ["Engineering", "HN"],
                    "publishedAt": published_at,
                }
            )
        return items
    except Exception:
        return []


async def _fetch_devto_news(client: httpx.AsyncClient) -> list[dict]:
    try:
        res = await client.get(
            "https://dev.to/api/articles?top=1&per_page=10",
            headers={"User-Agent": "CampusHive-App", "Accept": "application/json"},
        )
        if res.status_code != 200:
            return []
        items = []
        for d in (res.json() or [])[:10]:
            url = str(d.get("url") or "")
            if not _is_safe_http_url(url):
                continue
            tags = [str(t) for t in (d.get("tag_list") or [])[:3] if t]
            items.append(
                {
                    "id": f"devto-{d.get('id')}",
                    "title": str(d.get("title") or "Dev.to Article"),
                    "url": url,
                    "source": "Dev.to",
                    "domain": "dev.to",
                    "score": int(d.get("public_reactions_count") or 0),
                    "commentsCount": int(d.get("comments_count") or 0),
                    "tags": tags or ["Dev", "Tutorial"],
                    "publishedAt": str(d.get("published_at") or datetime.now(timezone.utc).isoformat()),
                }
            )
        return items
    except Exception:
        return []


async def _fetch_lobsters_news(client: httpx.AsyncClient) -> list[dict]:
    try:
        res = await client.get(
            "https://lobste.rs/hottest.json",
            headers={"User-Agent": "CampusHive-App", "Accept": "application/json"},
        )
        if res.status_code != 200:
            return []
        items = []
        for d in (res.json() or [])[:10]:
            url = str(d.get("url") or d.get("short_id_url") or "")
            if not _is_safe_http_url(url):
                continue
            tags = [str(t) for t in (d.get("tags") or [])[:3] if t]
            items.append(
                {
                    "id": f"lob-{d.get('short_id')}",
                    "title": str(d.get("title") or "Lobsters Story"),
                    "url": url,
                    "source": "Lobste.rs",
                    "domain": _extract_domain(url),
                    "score": int(d.get("score") or 0),
                    "commentsCount": int(d.get("comment_count") or 0),
                    "tags": tags or ["Systems", "CS"],
                    "publishedAt": str(d.get("created_at") or datetime.now(timezone.utc).isoformat()),
                }
            )
        return items
    except Exception:
        return []


@app.get("/api/news")
async def list_dev_news(_: dict = Depends(require_user)):
    now_ts = datetime.now(timezone.utc).timestamp()
    cached_payload = _news_cache.get("payload")
    if cached_payload is not None and now_ts < float(_news_cache.get("expires_at", 0.0)):
        return cached_payload

    async with httpx.AsyncClient(timeout=5.0) as client:
        hn, devto, lobsters = await asyncio.gather(
            _fetch_hn_news(client),
            _fetch_devto_news(client),
            _fetch_lobsters_news(client),
        )

    merged: list[dict] = []
    seen_urls: set[str] = set()
    # Interleave sources so the top of the feed shows a balanced mix.
    max_len = max(len(hn), len(devto), len(lobsters), 0)
    for idx in range(max_len):
        for bucket in (devto, hn, lobsters):
            if idx < len(bucket):
                item = bucket[idx]
                key = item["url"].lower()
                if key not in seen_urls:
                    seen_urls.add(key)
                    merged.append(item)

    result = {
        "live": len(merged) > 0,
        "articles": merged,
        "syncedAt": datetime.now(timezone.utc).isoformat(),
    }
    if merged:
        _news_cache["payload"] = result
        _news_cache["expires_at"] = now_ts + _NEWS_CACHE_TTL_SECONDS
    return result


_library_cache: dict[str, tuple[float, dict]] = {}
_LIBRARY_CACHE_TTL_SECONDS = 3600


async def _fetch_openlibrary_books(client: httpx.AsyncClient, q: str) -> list[dict]:
    try:
        res = await client.get(
            "https://openlibrary.org/search.json",
            params={"q": q, "has_fulltext": "true", "limit": "15"},
            headers={"User-Agent": "CampusHive-Library"},
        )
        if res.status_code != 200:
            return []
        items = []
        for doc in res.json().get("docs") or []:
            title = str(doc.get("title") or "").strip()
            if not title:
                continue
            ia_list = doc.get("ia") or []
            ia_id = str(ia_list[0]).strip() if ia_list else ""
            key = str(doc.get("key") or "")
            if not ia_id and not key:
                continue
            authors = ", ".join(str(a) for a in (doc.get("author_name") or [])[:2]) or "Open Library"
            cover_i = doc.get("cover_i")
            cover_url = f"https://covers.openlibrary.org/b/id/{cover_i}-M.jpg" if cover_i else ""
            read_url = f"https://archive.org/details/{ia_id}" if ia_id else f"https://openlibrary.org{key}"
            embed_url = f"https://archive.org/embed/{ia_id}" if ia_id else ""
            items.append(
                {
                    "id": f"ol-{ia_id or key}",
                    "title": title,
                    "authors": authors,
                    "year": str(doc.get("first_publish_year") or ""),
                    "source": "Open Library",
                    "coverUrl": cover_url,
                    "readUrl": read_url,
                    "embedUrl": embed_url,
                    "subjects": [str(s) for s in (doc.get("subject") or [])[:3]],
                }
            )
        return items
    except Exception:
        return []


async def _fetch_doab_books(client: httpx.AsyncClient, q: str) -> list[dict]:
    try:
        res = await client.get(
            "https://directory.doabooks.org/rest/search",
            params={"query": q, "expand": "metadata,bitstreams"},
            headers={"User-Agent": "CampusHive-Library", "Accept": "application/json"},
        )
        if res.status_code != 200:
            return []
        raw = res.json()
        if not isinstance(raw, list):
            return []
        items = []
        for entry in raw[:12]:
            title = str(entry.get("name") or "").strip()
            handle = str(entry.get("handle") or "").strip()
            if not title:
                continue
            meta = entry.get("metadata") or []
            authors = []
            year = ""
            for m in meta:
                k = str(m.get("key") or "")
                v = str(m.get("value") or "").strip()
                if not v:
                    continue
                if "contributor" in k and len(authors) < 2:
                    authors.append(v)
                elif k == "dc.date.issued" and not year:
                    year = v[:4]
            pdf_url = ""
            for bs in entry.get("bitstreams") or []:
                b_name = str(bs.get("name") or "").lower()
                retrieve = str(bs.get("retrieveLink") or "")
                if retrieve and (b_name.endswith(".pdf") or "pdf" in str(bs.get("mimeType") or "").lower()):
                    pdf_url = f"https://directory.doabooks.org{retrieve}"
                    break
            read_url = pdf_url or (f"https://directory.doabooks.org/handle/{handle}" if handle else "")
            if not read_url:
                continue
            items.append(
                {
                    "id": f"doab-{entry.get('uuid') or handle}",
                    "title": title,
                    "authors": ", ".join(authors) or "DOAB Open Access",
                    "year": year,
                    "source": "DOAB Open Access",
                    "coverUrl": "",
                    "readUrl": read_url,
                    "embedUrl": pdf_url,
                    "subjects": ["Academic", "Open Access"],
                }
            )
        return items
    except Exception:
        return []


@app.get("/api/library")
async def search_library(q: str = Query(default="algorithms", min_length=2, max_length=80)):
    norm_q = " ".join(q.strip().split())
    cache_key = norm_q.lower()
    now_ts = datetime.now(timezone.utc).timestamp()
    cached = _library_cache.get(cache_key)
    if cached and now_ts < cached[0]:
        return cached[1]

    async with httpx.AsyncClient(timeout=8.0) as client:
        ol_books, doab_books = await asyncio.gather(
            _fetch_openlibrary_books(client, norm_q),
            _fetch_doab_books(client, norm_q),
        )

    merged: list[dict] = []
    seen_titles: set[str] = set()
    for book in doab_books + ol_books:
        t_key = book["title"].lower()[:60]
        if t_key not in seen_titles:
            seen_titles.add(t_key)
            merged.append(book)

    # Lightweight relevance ranking (title match > author match > embeddable reader)
    q_tokens = [tok for tok in cache_key.split(" ") if len(tok) > 1]

    def _score(b: dict) -> tuple[int, int]:
        t = b["title"].lower()
        a = b["authors"].lower()
        pts = sum(3 for tok in q_tokens if tok in t) + sum(1 for tok in q_tokens if tok in a)
        return (pts, 1 if b["embedUrl"] else 0)

    merged.sort(key=_score, reverse=True)
    result = {"query": norm_q, "books": merged[:24]}
    if merged:
        _library_cache[cache_key] = (now_ts + _LIBRARY_CACHE_TTL_SECONDS, result)
    return result
