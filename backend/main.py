import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
import html as html_lib
import json
import re
import secrets
import smtplib
import time
import uuid
from urllib.parse import quote, unquote, urljoin, urlparse

import httpx
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, StreamingResponse
from pydantic import BaseModel

from auth import (
    get_current_user,
    invalidate_user_cache,
    require_owner,
    require_user,
    router as auth_router,
)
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
    is_protected_admin_email,
)
from db import DATABASE_URL, close_pool, get_connection, init_db
from drive_sync import sync_drive_pyqs, trigger_background_drive_sync


async def _drive_sync_loop() -> None:
    await asyncio.sleep(2)
    while True:
        try:
            await sync_drive_pyqs(get_connection)
        except asyncio.CancelledError:
            raise
        except Exception:
            pass
        await asyncio.sleep(1800)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    sync_task = asyncio.create_task(_drive_sync_loop())
    try:
        yield
    finally:
        sync_task.cancel()
        try:
            await sync_task
        except asyncio.CancelledError:
            pass
        close_pool()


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
        "isOwner": is_owner_email(row["email"]),
        "isProtected": is_protected_admin_email(row["email"]),
    }


def _row_to_review(row) -> dict:
    return {
        "id": row["id"],
        "resourceSlug": row["resource_slug"],
        "userEmail": row["user_email"],
        "userName": row["user_name"],
        "rating": int(row["rating"]),
        "comment": row["comment"],
        "createdAt": row["created_at"],
    }


class CreateReviewRequest(BaseModel):
    slug: str
    rating: int = 5
    comment: str


def _row_to_submission(row) -> dict:
    raw_url = row["url"] or ""
    safe_url = raw_url if _is_safe_http_url(raw_url) else "#"
    keys = row.keys()
    return {
        "id": row["id"],
        "title": row["title"],
        "url": safe_url,
        "shelf": row["shelf"],
        "type": row["type"],
        "pricing": row["pricing"],
        "note": row["note"],
        "thumbnailUrl": row["thumbnail_url"] if "thumbnail_url" in keys and row["thumbnail_url"] else None,
        "submittedBy": row["submitted_by"] if "submitted_by" in keys and row["submitted_by"] else None,
        "status": row["status"],
        "createdAt": row["created_at"],
    }


_THUMB_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}

_DEVTO_RESERVED_SEGMENTS = {
    "t",
    "tag",
    "tags",
    "top",
    "latest",
    "videos",
    "podcasts",
    "listings",
    "connect",
    "api",
    "search",
    "about",
    "contact",
    "privacy",
    "terms",
    "code-of-conduct",
    "enter",
    "new",
}


def _extract_tag_attr(tag: str, attr: str) -> str | None:
    m = re.search(
        rf'\b{attr}\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))',
        tag,
        re.IGNORECASE,
    )
    if not m:
        return None
    val = next((g for g in m.groups() if g is not None), "").strip()
    return html_lib.unescape(val) if val else None


def _extract_html_thumbnail(html_text: str, base_url: str) -> str | None:
    """Extract the best OpenGraph/Twitter image or site icon from HTML."""
    meta_priority = {
        "og:image": 0,
        "og:image:secure_url": 1,
        "og:image:url": 2,
        "twitter:image": 3,
        "twitter:image:src": 4,
        "image": 5,
    }
    best_meta: tuple[int, str] | None = None
    for tag in re.findall(r"<meta\b[^>]*>", html_text, re.IGNORECASE):
        key = (
            _extract_tag_attr(tag, "property")
            or _extract_tag_attr(tag, "name")
            or _extract_tag_attr(tag, "itemprop")
            or ""
        ).lower()
        if key not in meta_priority:
            continue
        content = _extract_tag_attr(tag, "content")
        if not content:
            continue
        candidate = urljoin(base_url, content)
        if not _is_safe_http_url(candidate):
            continue
        rank = meta_priority[key]
        if best_meta is None or rank < best_meta[0]:
            best_meta = (rank, candidate[:500])
            if rank == 0:
                return best_meta[1]

    if best_meta is not None:
        return best_meta[1]

    link_priority = {
        "image_src": 0,
        "apple-touch-icon": 1,
        "apple-touch-icon-precomposed": 2,
        "icon": 3,
        "shortcut icon": 4,
    }
    best_link: tuple[int, str] | None = None
    for tag in re.findall(r"<link\b[^>]*>", html_text, re.IGNORECASE):
        rel = (_extract_tag_attr(tag, "rel") or "").lower()
        href = _extract_tag_attr(tag, "href")
        if not rel or not href:
            continue
        rank = link_priority.get(rel)
        if rank is None:
            tokens = rel.split()
            for token in tokens:
                if token in link_priority:
                    rank = link_priority[token]
                    break
        if rank is None:
            continue
        candidate = urljoin(base_url, href)
        if not _is_safe_http_url(candidate):
            continue
        if best_link is None or rank < best_link[0]:
            best_link = (rank, candidate[:500])

    return best_link[1] if best_link is not None else None


async def _fetch_page_thumbnail(page_url: str) -> str | None:
    """Resolve an OpenGraph/Twitter preview image or platform thumbnail for a submitted URL."""
    try:
        parsed = urlparse(page_url)
        host = (parsed.hostname or "").lower()
        path = parsed.path or ""

        # Fast-path well-known platforms
        if "youtu.be" in host:
            vid = path.strip("/").split("/")[0]
            if vid:
                return f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"
        if "youtube.com" in host or "youtu.be" in host:
            m_v = re.search(r"[?&]v=([A-Za-z0-9_-]{6,})", parsed.query or "")
            if not m_v:
                m_v = re.search(r"/(?:shorts|embed|live)/([A-Za-z0-9_-]{6,})", path)
            if m_v:
                return f"https://i.ytimg.com/vi/{m_v.group(1)}/hqdefault.jpg"
            # Handle YouTube playlists / channels / handles via official oEmbed API
            try:
                async with httpx.AsyncClient(timeout=5.0, follow_redirects=True) as yt_client:
                    oe = await yt_client.get(
                        "https://www.youtube.com/oembed",
                        params={"url": page_url, "format": "json"},
                    )
                    if oe.status_code == 200:
                        thumb = oe.json().get("thumbnail_url")
                        if thumb and _is_safe_http_url(thumb):
                            return str(thumb)[:500]
            except Exception:
                pass
        if host == "github.com" or host == "www.github.com":
            parts = [p for p in path.split("/") if p]
            if len(parts) >= 2:
                return f"https://opengraph.githubassets.com/1/{parts[0]}/{parts[1]}"
            if len(parts) == 1:
                return f"https://github.com/{parts[0]}.png?size=400"

        if host in ("dev.to", "www.dev.to"):
            parts = [p for p in path.split("/") if p]
            if len(parts) >= 2 and parts[0].lower() not in _DEVTO_RESERVED_SEGMENTS:
                try:
                    async with httpx.AsyncClient(timeout=5.0, follow_redirects=True) as dev_client:
                        api_res = await dev_client.get(
                            f"https://dev.to/api/articles/{quote(parts[0], safe='')}/{quote(parts[1], safe='')}",
                            headers={"Accept": "application/json", "User-Agent": _THUMB_HEADERS["User-Agent"]},
                        )
                        if api_res.status_code == 200:
                            article = api_res.json()
                            thumb = article.get("social_image") or article.get("cover_image")
                            if thumb and _is_safe_http_url(str(thumb)):
                                return str(thumb)[:500]
                except Exception:
                    pass

        async with httpx.AsyncClient(timeout=7.0, follow_redirects=True) as client:
            try:
                res = await client.get(page_url, headers=_THUMB_HEADERS)
                if (
                    res.status_code == 200
                    and "text/html" in (res.headers.get("content-type") or "").lower()
                ):
                    extracted = _extract_html_thumbnail(res.text[:500_000], str(res.url))
                    if extracted:
                        return extracted
            except Exception:
                pass

            # Fallback to Microlink metadata API for JS-rendered or bot-protected sites
            try:
                ml = await client.get(
                    f"https://api.microlink.io/?url={quote(page_url, safe='')}",
                    headers={"Accept": "application/json"},
                )
                if ml.status_code == 200:
                    payload = ml.json()
                    if payload.get("status") == "success":
                        data = payload.get("data") or {}
                        for field in ("image", "logo"):
                            obj = data.get(field)
                            candidate = obj.get("url") if isinstance(obj, dict) else None
                            if candidate and _is_safe_http_url(candidate):
                                return str(candidate)[:500]
            except Exception:
                pass

        if host:
            return f"https://www.google.com/s2/favicons?domain={host}&sz=256"
    except Exception:
        pass
    return None


def _row_to_pyq(row) -> dict:
    raw_url = row["url"] or ""
    safe_url = raw_url if _is_safe_http_url(raw_url) else "#"
    keys = row.keys()
    return {
        "id": row["id"],
        "code": row["code"],
        "subject": row["subject"],
        "branch": row["branch"],
        "semester": row["semester"],
        "years": row["years"],
        "url": safe_url,
        "college": row["college"] if "college" in keys and row["college"] else None,
        "status": (row["status"] if "status" in keys and row["status"] else "approved"),
        "submittedBy": row["submitted_by"] if "submitted_by" in keys else None,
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
    college: str | None = None


class UpdatePyqStatusRequest(BaseModel):
    id: str
    status: str


class HiddenItemRequest(BaseModel):
    type: str
    id: str


# ---------- Health ----------

@app.get("/api/health")
def health():
    return {
        "ok": True,
        "googleAuthConfigured": is_google_auth_configured(),
    }


# ---------- Users ----------


_IST_TZ = timezone(timedelta(hours=5, minutes=30))


def _today_ist() -> str:
    return datetime.now(_IST_TZ).strftime("%Y-%m-%d")


def _record_daily_active(conn, email: str, delta_seconds: int = 0) -> None:
    clean = (email or "").strip().lower()
    if not clean:
        return
    delta = max(0, int(delta_seconds))
    try:
        conn.execute(
            """
            INSERT INTO daily_active_users (day, email, active_seconds)
            VALUES (?, ?, ?)
            ON CONFLICT (day, email) DO UPDATE
            SET active_seconds = COALESCE(daily_active_users.active_seconds, 0) + ?
            """,
            (_today_ist(), clean, delta, delta),
        )
    except Exception:
        pass


@app.get("/api/users")
def list_or_me_users(me: str | None = Query(default=None), current_user: dict | None = Depends(get_current_user)):
    if me == "1":
        if not current_user:
            return {"user": None}
        with get_connection() as conn:
            _record_daily_active(conn, current_user["email"])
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


def _is_safe_http_url(url: str) -> bool:
    try:
        parsed = urlparse(url.strip())
        return parsed.scheme in ("http", "https") and bool(parsed.netloc)
    except Exception:
        return False


@app.post("/api/users")
def verify_student(payload: VerifyHitRequest, current_user: dict = Depends(require_user)):
    university = payload.university.strip()[:100]
    college = payload.college.strip()[:120]
    if not university or not college:
        raise HTTPException(
            status_code=400, detail="University name and college name are required."
        )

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
                status_code=400, detail="Your campus profile is already verified."
            )

        roll_value = re.sub(r"\s+", " ", (payload.rollNumber or "").strip()).upper()
        if roll_value:
            if not re.match(r"^[A-Za-z0-9][A-Za-z0-9/\- ]{2,39}$", roll_value):
                raise HTTPException(
                    status_code=400,
                    detail="Roll number must be 3–40 characters (letters, numbers, '/', '-', or spaces).",
                )
            conflict = conn.execute(
                """
                SELECT id FROM users
                WHERE LOWER(COALESCE(university, 'MAKAUT')) = ?
                  AND UPPER(roll_number) = ?
                  AND id != ?
                """,
                (university.lower(), roll_value, existing["id"]),
            ).fetchone()
            if conflict:
                raise HTTPException(
                    status_code=409,
                    detail="This university roll number is already linked to another account.",
                )

        conn.execute(
            """
            UPDATE users
            SET university = ?,
                college = ?,
                program_type = ?,
                branch = ?,
                roll_number = COALESCE(NULLIF(?, ''), roll_number),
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
                roll_value,
                existing["id"],
            ),
        )
        updated = conn.execute("SELECT * FROM users WHERE id = ?", (existing["id"],)).fetchone()

    invalidate_user_cache(current_user["email"])
    return {"user": _row_to_user(updated)}


@app.patch("/api/users")
def update_user_status(payload: UpdateUserStatusRequest, _: dict = Depends(require_owner)):
    if not payload.id.strip() or payload.verificationStatus not in ("unverified", "verified", "blocked"):
        raise HTTPException(status_code=400, detail="Valid user id and status are required.")

    with get_connection() as conn:
        existing = conn.execute("SELECT id, email FROM users WHERE id = ?", (payload.id.strip(),)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="User not found.")
        if payload.verificationStatus == "blocked" and is_protected_admin_email(existing["email"]):
            raise HTTPException(status_code=400, detail="Cannot block a protected admin account.")

        conn.execute(
            "UPDATE users SET verification_status = ? WHERE id = ?",
            (payload.verificationStatus, payload.id.strip()),
        )
        updated = conn.execute("SELECT * FROM users WHERE id = ?", (payload.id.strip(),)).fetchone()
    invalidate_user_cache(existing["email"])

    return {"user": _row_to_user(updated)}


class HeartbeatRequest(BaseModel):
    seconds: int = 0


@app.post("/api/users/heartbeat")
def record_heartbeat(payload: HeartbeatRequest, current_user: dict = Depends(require_user)):
    delta = max(0, min(int(payload.seconds), 120))
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        _record_daily_active(conn, current_user["email"], delta)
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


@app.get("/api/admin/daily-active")
def get_daily_active(
    days: int = Query(default=14, ge=1, le=60),
    start: str | None = Query(default=None),
    end: str | None = Query(default=None),
    _: dict = Depends(require_owner),
):
    now_ist = datetime.now(_IST_TZ)
    today_date = now_ist.date()

    end_date = today_date
    if end:
        try:
            end_date = datetime.strptime(end.strip()[:10], "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end date (use YYYY-MM-DD).")

    start_date = end_date - timedelta(days=days - 1)
    if start:
        try:
            start_date = datetime.strptime(start.strip()[:10], "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start date (use YYYY-MM-DD).")

    if start_date > end_date:
        start_date, end_date = end_date, start_date

    span_days = (end_date - start_date).days + 1
    if span_days > 60:
        start_date = end_date - timedelta(days=59)
        span_days = 60

    start_str = start_date.strftime("%Y-%m-%d")
    end_str = end_date.strftime("%Y-%m-%d")
    five_min_ago = (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat()

    counts: dict[str, int] = {}
    usage_secs: dict[str, int] = {}
    active_now = 0
    total_users = 0
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT day,
                   COUNT(DISTINCT LOWER(email)) AS cnt,
                   COALESCE(SUM(COALESCE(active_seconds, 0)), 0) AS secs
            FROM daily_active_users
            WHERE day >= ? AND day <= ?
            GROUP BY day
            """,
            (start_str, end_str),
        ).fetchall()
        for r in rows:
            day_k = str(r["day"])
            counts[day_k] = int(r["cnt"] or 0)
            usage_secs[day_k] = int(r["secs"] or 0)

        # Include fallback counts from users' first_login_at, last_login_at, and
        # last_active_at for days before daily_active_users tracking was deployed.
        user_rows = conn.execute(
            """
            SELECT email, name, branch, college, university, verification_status,
                   login_count, active_seconds, first_login_at, last_active_at, last_login_at
            FROM users
            """
        ).fetchall()
        total_users = len(user_rows)

        today_str = today_date.strftime("%Y-%m-%d")
        wau_cutoff = (today_date - timedelta(days=6)).strftime("%Y-%m-%d")
        mau_cutoff = (today_date - timedelta(days=29)).strftime("%Y-%m-%d")

        wau_emails: set[str] = set()
        mau_emails: set[str] = set()
        dau_30_rows = conn.execute(
            "SELECT DISTINCT day, LOWER(email) AS email FROM daily_active_users WHERE day >= ?",
            (mau_cutoff,),
        ).fetchall()
        for dr in dau_30_rows:
            d_str = str(dr["day"])
            em = str(dr["email"])
            mau_emails.add(em)
            if d_str >= wau_cutoff:
                wau_emails.add(em)

        new_today = 0
        new_week = 0
        total_active_secs = 0
        branch_counts: dict[str, int] = {}
        college_counts: dict[str, int] = {}
        user_activity_list: list[dict] = []

        fallback_sets: dict[str, set[str]] = {}
        for u in user_rows:
            if u["last_active_at"] and str(u["last_active_at"]) >= five_min_ago:
                active_now += 1
            email_lower = str(u["email"]).lower()
            secs = int(u["active_seconds"] or 0)
            total_active_secs += secs

            br = (u["branch"] or "").strip()
            if br:
                branch_counts[br] = branch_counts.get(br, 0) + 1
            col = (u["college"] or u["university"] or "").strip()
            if col:
                college_counts[col] = college_counts.get(col, 0) + 1

            user_activity_list.append(
                {
                    "name": (u["name"] or email_lower.split("@")[0])[:40],
                    "email": email_lower,
                    "branch": br or "—",
                    "loginCount": int(u["login_count"] or 0),
                    "activeSeconds": secs,
                }
            )

            first_raw = u["first_login_at"]
            if first_raw:
                try:
                    fdt = datetime.fromisoformat(str(first_raw).replace("Z", "+00:00"))
                    if fdt.tzinfo is None:
                        fdt = fdt.replace(tzinfo=timezone.utc)
                    f_ist = fdt.astimezone(_IST_TZ).strftime("%Y-%m-%d")
                    if f_ist == today_str:
                        new_today += 1
                    if f_ist >= wau_cutoff:
                        new_week += 1
                except Exception:
                    pass

            for ts_raw in (u["first_login_at"], u["last_login_at"], u["last_active_at"]):
                if not ts_raw:
                    continue
                try:
                    dt = datetime.fromisoformat(str(ts_raw).replace("Z", "+00:00"))
                    if dt.tzinfo is None:
                        dt = dt.replace(tzinfo=timezone.utc)
                    day_ist = dt.astimezone(_IST_TZ).strftime("%Y-%m-%d")
                    if day_ist >= mau_cutoff:
                        mau_emails.add(email_lower)
                    if day_ist >= wau_cutoff:
                        wau_emails.add(email_lower)
                    if start_str <= day_ist <= end_str:
                        fallback_sets.setdefault(day_ist, set()).add(email_lower)
                except Exception:
                    continue
        for day_k, ems in fallback_sets.items():
            if len(ems) > counts.get(day_k, 0):
                counts[day_k] = len(ems)

        saved_row = conn.execute(
            "SELECT COUNT(*) AS cnt FROM user_saved WHERE saved_slugs != '[]' OR saved_bookmarks != '[]'"
        ).fetchone()
        saved_users_count = int(saved_row["cnt"] or 0) if saved_row else 0

    series = []
    peak = 0
    for offset in range(span_days):
        d = start_date + timedelta(days=offset)
        day_str = d.strftime("%Y-%m-%d")
        cnt = counts.get(day_str, 0)
        secs = usage_secs.get(day_str, 0)
        if cnt > peak:
            peak = cnt
        series.append(
            {
                "day": day_str,
                "label": d.strftime("%b %d"),
                "count": cnt,
                "usageSeconds": secs,
            }
        )

    top_branches = [
        {"label": k, "count": v}
        for k, v in sorted(branch_counts.items(), key=lambda x: (-x[1], x[0]))[:8]
    ]
    top_colleges = [
        {"label": k, "count": v}
        for k, v in sorted(college_counts.items(), key=lambda x: (-x[1], x[0]))[:6]
    ]
    top_users = sorted(
        user_activity_list,
        key=lambda x: (-x["activeSeconds"], -x["loginCount"]),
    )[:5]

    return {
        "days": series,
        "startDate": start_str,
        "endDate": end_str,
        "todayCount": counts.get(today_str, 0),
        "todayUsageSeconds": usage_secs.get(today_str, 0),
        "totalUsers": total_users,
        "activeNow": active_now,
        "peakCount": peak,
        "wau": len(wau_emails),
        "mau": len(mau_emails),
        "newToday": new_today,
        "newWeek": new_week,
        "totalActiveSeconds": total_active_secs,
        "avgActiveSeconds": (total_active_secs // total_users) if total_users > 0 else 0,
        "savedUsersCount": saved_users_count,
        "branches": top_branches,
        "colleges": top_colleges,
        "topUsers": top_users,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
    }


class RollNumberUpdateRequest(BaseModel):
    college: str = ""
    rollNumber: str = ""


_ROLL_NUMBER_PATTERN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9/\- ]{2,39}$")


@app.post("/api/users/roll-number")
def update_user_roll_number(payload: RollNumberUpdateRequest, current_user: dict = Depends(require_user)):
    college = re.sub(r"\s+", " ", (payload.college or "").strip())[:120]
    if not college:
        raise HTTPException(status_code=400, detail="Please enter your college name.")

    roll = re.sub(r"\s+", " ", (payload.rollNumber or "").strip()).upper()
    if roll and not _ROLL_NUMBER_PATTERN.match(roll):
        raise HTTPException(
            status_code=400,
            detail="Roll number must be 3–40 characters (letters, numbers, '/', '-', or spaces).",
        )

    with get_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM users WHERE LOWER(email) = LOWER(?)",
            (current_user["email"],),
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="User record not found. Please sign in again.")

        if roll:
            university = (existing["university"] or "MAKAUT").strip().lower()
            conflict = conn.execute(
                """
                SELECT id FROM users
                WHERE LOWER(COALESCE(university, 'MAKAUT')) = ?
                  AND UPPER(roll_number) = ?
                  AND id != ?
                """,
                (university, roll, existing["id"]),
            ).fetchone()
            if conflict:
                raise HTTPException(
                    status_code=409,
                    detail="This university roll number is already linked to another account.",
                )

            conn.execute(
                """
                UPDATE users
                SET college = ?,
                    roll_number = ?,
                    verification_status = CASE
                        WHEN verification_status = 'blocked' THEN 'blocked'
                        ELSE 'verified'
                    END
                WHERE id = ?
                """,
                (college, roll, existing["id"]),
            )
        else:
            conn.execute(
                """
                UPDATE users
                SET college = ?,
                    verification_status = CASE
                        WHEN verification_status = 'blocked' THEN 'blocked'
                        ELSE 'verified'
                    END
                WHERE id = ?
                """,
                (college, existing["id"]),
            )
        updated = conn.execute("SELECT * FROM users WHERE id = ?", (existing["id"],)).fetchone()

    invalidate_user_cache(current_user["email"])
    return {"ok": True, "user": _row_to_user(updated)}


class AvatarUpdateRequest(BaseModel):
    image: str | None = None


@app.post("/api/users/avatar")
def update_user_avatar(payload: AvatarUpdateRequest, current_user: dict = Depends(require_user)):
    img = (payload.image or "").strip()
    if img:
        if len(img) > 450_000:
            raise HTTPException(status_code=400, detail="Image too large (max 450 KB).")
        if not (img.startswith("data:image/") or img.startswith("https://")):
            raise HTTPException(status_code=400, detail="Invalid image format.")

    with get_connection() as conn:
        conn.execute(
            "UPDATE users SET image = ? WHERE LOWER(email) = LOWER(?)",
            (img or None, current_user["email"]),
        )
    invalidate_user_cache(current_user["email"])
    return {"ok": True, "image": img or None}


class FeedbackRequest(BaseModel):
    category: str = "General feedback"
    platform: str = "Web"
    message: str


_FEEDBACK_WINDOW_SECONDS = 60
_FEEDBACK_MAX_PER_WINDOW = 3
_feedback_timestamps: dict[str, list[float]] = {}


def _send_feedback_email(sender_email: str, sender_name: str, category: str, platform: str, message: str) -> None:
    subject = f"[CampusHive Feedback · {platform}] {category}"
    body = (
        f"From: {sender_name} ({sender_email})\n"
        f"Platform: {platform}\n"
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
    platform = payload.platform.strip()[:20] or "Web"
    message = payload.message.strip()[:2000]
    if len(message) < 5:
        raise HTTPException(status_code=400, detail="Please enter at least 5 characters.")

    try:
        _send_feedback_email(
            sender_email=current_user["email"],
            sender_name=current_user.get("name") or current_user["email"],
            category=category,
            platform=platform,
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


class AvatarUpdateRequest(BaseModel):
    image: str | None = None


@app.post("/api/users/avatar")
def update_user_avatar(payload: AvatarUpdateRequest, current_user: dict = Depends(require_user)):
    img = (payload.image or "").strip()
    if img:
        if len(img) > 450_000:
            raise HTTPException(status_code=400, detail="Image too large (max 450 KB).")
        if not (img.startswith("data:image/") or img.startswith("https://")):
            raise HTTPException(status_code=400, detail="Invalid image format.")

    with get_connection() as conn:
        conn.execute(
            "UPDATE users SET image = ? WHERE LOWER(email) = LOWER(?)",
            (img or None, current_user["email"]),
        )
    invalidate_user_cache(current_user["email"])
    return {"ok": True, "image": img or None}


@app.delete("/api/users")
def delete_user(id: str = Query(..., min_length=1), _: dict = Depends(require_owner)):
    user_id = id.strip()
    with get_connection() as conn:
        existing = conn.execute("SELECT id, email FROM users WHERE id = ?", (user_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="User not found.")
        if is_protected_admin_email(existing["email"]):
            raise HTTPException(status_code=400, detail="Cannot delete a protected admin account.")
        conn.execute("DELETE FROM users WHERE id = ?", (user_id,))

    return {"ok": True, "deletedId": user_id}


# ---------- Submissions ----------

@app.get("/api/submissions/public/{sub_id}")
def get_public_submission(sub_id: str):
    """Return a single approved community submission for public /r/<slug> pages."""
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM submissions WHERE id = ? AND status = 'approved'",
            (sub_id.strip(),),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Submission not found.")
    return {"submission": _row_to_submission(row)}


@app.get("/api/submissions")
async def list_submissions(current_user: dict = Depends(require_user)):
    with get_connection() as conn:
        if current_user.get("isOwner"):
            rows = conn.execute(
                "SELECT * FROM submissions ORDER BY created_at DESC"
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM submissions WHERE status = 'approved' ORDER BY created_at DESC"
            ).fetchall()

    items = [_row_to_submission(r) for r in rows]
    missing = [it for it in items if not it.get("thumbnailUrl") and _is_safe_http_url(it.get("url", ""))][:5]
    if missing:
        fetched = await asyncio.gather(
            *[_fetch_page_thumbnail(it["url"]) for it in missing],
            return_exceptions=True,
        )
        updates: list[tuple[str, str]] = []
        for it, thumb in zip(missing, fetched):
            if isinstance(thumb, str) and _is_safe_http_url(thumb):
                it["thumbnailUrl"] = thumb
                updates.append((thumb, it["id"]))
        if updates:
            with get_connection() as conn:
                conn.executemany(
                    "UPDATE submissions SET thumbnail_url = ? WHERE id = ?",
                    updates,
                )

    return {"submissions": items}


_SUBMISSION_WINDOW_SECONDS = 60
_SUBMISSION_MAX_PER_WINDOW = 5
_submission_timestamps: dict[str, list[float]] = {}


@app.post("/api/submissions", status_code=201)
async def create_submission(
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
    thumbnail_url = await _fetch_page_thumbnail(url)
    submitted_by = str(current_user.get("name") or current_user.get("email") or "").strip() or None

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO submissions (id, title, url, shelf, type, pricing, note, thumbnail_url, submitted_by, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
            """,
            (
                sub_id,
                title,
                url,
                (payload.shelf.strip() or "dsa")[:40],
                (payload.type.strip() or "Course")[:40],
                (payload.pricing.strip() or "Free")[:40],
                payload.note.strip()[:500],
                thumbnail_url,
                submitted_by,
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


@app.get("/api/pdf")
async def proxy_pdf(url: str = Query(..., min_length=1)):
    raw_url = url.strip()
    if not _is_safe_http_url(raw_url):
        raise HTTPException(status_code=400, detail="Invalid or unsafe URL.")
    parsed = urlparse(raw_url)
    host = (parsed.hostname or "").lower()
    if host in ("localhost", "127.0.0.1", "0.0.0.0", "::1") or host.endswith((".local", ".internal")):
        raise HTTPException(status_code=403, detail="Blocked host.")
    if re.match(r"^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)", host):
        raise HTTPException(status_code=403, detail="Blocked host.")

    async def stream():
        async with httpx.AsyncClient(follow_redirects=True, timeout=25.0) as client:
            async with client.stream("GET", raw_url, headers={"User-Agent": "CampusHive-PDF-Proxy/1.0"}) as resp:
                if resp.status_code >= 400:
                    raise HTTPException(status_code=502, detail=f"Upstream returned {resp.status_code}")
                async for chunk in resp.aiter_bytes(chunk_size=65536):
                    yield chunk

    return StreamingResponse(
        stream(),
        media_type="application/pdf",
        headers={
            "Content-Disposition": "inline",
            "Cache-Control": "public, max-age=3600",
            "Access-Control-Allow-Origin": "*",
        },
    )


# ---------- Resource Reviews ----------


@app.get("/api/reviews")
def list_resource_reviews(slug: str = Query(..., min_length=1)):
    clean_slug = slug.strip()
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM resource_reviews WHERE resource_slug = ? ORDER BY created_at DESC, id DESC",
            (clean_slug,),
        ).fetchall()
    return {"reviews": [_row_to_review(r) for r in rows]}


@app.post("/api/reviews", status_code=201)
def create_resource_review(payload: CreateReviewRequest, current_user: dict = Depends(require_user)):
    clean_slug = payload.slug.strip()
    clean_comment = payload.comment.strip()
    if not clean_slug or not clean_comment:
        raise HTTPException(status_code=400, detail="Resource slug and review comment are required.")
    if payload.rating < 1 or payload.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5.")
    if len(clean_comment) > 1000:
        clean_comment = clean_comment[:1000]

    rev_id = f"rev-{int(time.time() * 1000)}-{uuid.uuid4().hex[:5]}"
    created_at = datetime.now(timezone.utc).isoformat()
    user_email = str(current_user.get("email") or "").strip().lower()
    user_name = str(current_user.get("name") or user_email.split("@")[0] or "Student").strip()

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO resource_reviews (id, resource_slug, user_email, user_name, rating, comment, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (rev_id, clean_slug, user_email, user_name, payload.rating, clean_comment, created_at),
        )
        created = conn.execute("SELECT * FROM resource_reviews WHERE id = ?", (rev_id,)).fetchone()

    return {"review": _row_to_review(created)}


@app.delete("/api/reviews")
def delete_resource_review(id: str = Query(..., min_length=1), _: dict = Depends(require_owner)):
    rev_id = id.strip()
    with get_connection() as conn:
        existing = conn.execute("SELECT id FROM resource_reviews WHERE id = ?", (rev_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Review not found.")
        conn.execute("DELETE FROM resource_reviews WHERE id = ?", (rev_id,))
    return {"ok": True, "deletedId": rev_id}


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
async def list_pyqs(
    all: str | None = Query(default=None),
    refresh: str | None = Query(default=None),
    current_user: dict = Depends(require_user),
):
    if refresh == "1":
        await sync_drive_pyqs(get_connection, force=True)
    else:
        trigger_background_drive_sync(get_connection)
    include_all = all == "1" and bool(current_user.get("isOwner"))
    with get_connection() as conn:
        if include_all:
            rows = conn.execute(
                """
                SELECT * FROM pyqs
                ORDER BY CASE WHEN COALESCE(status, 'approved') = 'pending' THEN 0 ELSE 1 END,
                         updated_at DESC
                """
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT * FROM pyqs
                WHERE COALESCE(status, 'approved') = 'approved'
                ORDER BY updated_at DESC
                """
            ).fetchall()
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
                    INSERT INTO pyqs (id, code, subject, branch, semester, years, url, college, status, submitted_by, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'HIT Haldia', 'approved', ?, ?)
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
                            current_user["email"],
                            item["updated_at"],
                        )
                        for item in discovered
                    ],
                )

        drive_result = await sync_drive_pyqs(
            get_connection,
            submitted_by=current_user["email"],
            force=True,
        )

        with get_connection() as conn:
            all_rows = conn.execute(
                """
                SELECT * FROM pyqs
                WHERE COALESCE(status, 'approved') = 'approved'
                ORDER BY updated_at DESC
                """
            ).fetchall()

        total_added = len(discovered) + int(drive_result.get("added", 0))
        return {
            "synced": True,
            "hitReachable": reachable or int(drive_result.get("total_found", 0)) > 0,
            "added": total_added,
            "count": len(all_rows),
            "papers": [_row_to_pyq(r) for r in all_rows],
            "checkedAt": datetime.now(timezone.utc).isoformat(),
        }

    code = (payload.code or "").strip()[:30]
    subject = (payload.subject or "").strip()[:160]
    url = (payload.url or "").strip()[:500]
    college = (payload.college or "").strip()[:120] or None
    if not code or not subject or not url:
        raise HTTPException(status_code=400, detail="Subject code, name, and URL are required.")
    if not _is_safe_http_url(url):
        raise HTTPException(
            status_code=400, detail="PYQ URL must start with http:// or https://."
        )

    paper_id = f"{int(datetime.now(timezone.utc).timestamp() * 1000)}"
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    initial_status = "approved" if current_user.get("isOwner") else "pending"

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO pyqs (id, code, subject, branch, semester, years, url, college, status, submitted_by, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                paper_id,
                code,
                subject,
                payload.branch,
                payload.semester,
                payload.years.strip() or "2025",
                url,
                college,
                initial_status,
                current_user["email"],
                today,
            ),
        )
        created = conn.execute("SELECT * FROM pyqs WHERE id = ?", (paper_id,)).fetchone()

    return {
        "paper": _row_to_pyq(created),
        "pendingReview": initial_status == "pending",
    }


@app.patch("/api/pyqs")
def update_pyq_status(payload: UpdatePyqStatusRequest, _: dict = Depends(require_owner)):
    if not payload.id.strip() or payload.status not in ("pending", "approved", "rejected"):
        raise HTTPException(status_code=400, detail="Valid PYQ id and status are required.")

    with get_connection() as conn:
        existing = conn.execute("SELECT id FROM pyqs WHERE id = ?", (payload.id.strip(),)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="PYQ paper not found.")

        conn.execute(
            "UPDATE pyqs SET status = ? WHERE id = ?",
            (payload.status, payload.id.strip()),
        )
        updated = conn.execute("SELECT * FROM pyqs WHERE id = ?", (payload.id.strip(),)).fetchone()

    return {"paper": _row_to_pyq(updated)}


@app.delete("/api/pyqs")
def delete_pyq(id: str = Query(..., min_length=1), _: dict = Depends(require_owner)):
    pyq_id = id.strip()
    with get_connection() as conn:
        existing = conn.execute("SELECT id FROM pyqs WHERE id = ?", (pyq_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="PYQ paper not found.")
        conn.execute("DELETE FROM pyqs WHERE id = ?", (pyq_id,))

    return {"ok": True, "deletedId": pyq_id}


# ---------- Hidden / Removed Resources & PYQs ----------


@app.get("/api/hidden")
def list_hidden_items():
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT item_type, item_id FROM hidden_items ORDER BY hidden_at DESC"
        ).fetchall()
    resource_slugs = [r["item_id"] for r in rows if r["item_type"] == "resource"]
    pyq_ids = [r["item_id"] for r in rows if r["item_type"] == "pyq"]
    return {"resourceSlugs": resource_slugs, "pyqIds": pyq_ids}


@app.post("/api/hidden")
def hide_item(payload: HiddenItemRequest, current_user: dict = Depends(require_owner)):
    item_type = payload.type.strip().lower()
    item_id = payload.id.strip()
    if item_type not in ("resource", "pyq") or not item_id:
        raise HTTPException(status_code=400, detail="Valid type ('resource' or 'pyq') and id are required.")

    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        if item_type == "pyq":
            conn.execute("DELETE FROM pyqs WHERE id = ?", (item_id,))
        conn.execute(
            """
            INSERT INTO hidden_items (item_type, item_id, hidden_by, hidden_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT (item_type, item_id) DO NOTHING
            """,
            (item_type, item_id, current_user["email"], now),
        )
    return {"ok": True, "type": item_type, "id": item_id}


@app.delete("/api/hidden")
def restore_hidden_item(
    type: str = Query(..., min_length=1),
    id: str = Query(..., min_length=1),
    _: dict = Depends(require_owner),
):
    item_type = type.strip().lower()
    item_id = id.strip()
    if item_type not in ("resource", "pyq") or not item_id:
        raise HTTPException(status_code=400, detail="Valid type and id are required.")

    with get_connection() as conn:
        conn.execute(
            "DELETE FROM hidden_items WHERE item_type = ? AND item_id = ?",
            (item_type, item_id),
        )
    return {"ok": True, "type": item_type, "id": item_id}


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


def _normalize_thumb_url(raw: object) -> str | None:
    s = str(raw or "").strip()
    if not s:
        return None
    if s.startswith("//"):
        s = f"https:{s}"
    return s if _is_safe_http_url(s) else None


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
        for item in (res.json().get("hackathons") or [])[:30]:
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
                    "thumbnailUrl": _normalize_thumb_url(item.get("thumbnail_url")),
                    "tags": themes or ["Open", "Devpost"],
                }
            )
        return items
    except Exception:
        return []


async def _fetch_devfolio_hackathons(client: httpx.AsyncClient) -> list[dict]:
    try:
        res = await client.get(
            "https://api.devfolio.co/api/hackathons?filter=application_open&page=1&limit=100",
            headers={"User-Agent": "CampusHive-App", "Accept": "application/json"},
        )
        if res.status_code != 200:
            return []
        items = []
        for item in (res.json().get("result") or [])[:100]:
            slug = str(item.get("slug") or "").strip()
            if not slug:
                continue
            url = f"https://{slug}.devfolio.co/"
            is_online = bool(item.get("is_online"))
            city = str(item.get("city") or "").strip()
            country = str(item.get("country") or "").strip()
            full_loc = str(item.get("location") or "").strip()
            loc = (
                "Online"
                if is_online
                else (full_loc or ", ".join(p for p in (city, country) if p) or "India")
            )
            region = "Online" if is_online else ("India" if "india" in loc.lower() or not country else "Asia-Pacific")
            setting = item.get("hackathon_setting") or {}
            ends_at = str(
                setting.get("reg_ends_at")
                or item.get("reg_ends_at")
                or item.get("registration_ends_at")
                or item.get("apply_by")
                or item.get("starts_at")
                or item.get("ends_at")
                or ""
            )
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
                    "thumbnailUrl": _normalize_thumb_url(item.get("cover_img") or item.get("logo")),
                    "tags": ["Devfolio", "Open"],
                }
            )
        return items
    except Exception:
        return []


async def _fetch_unstop_hackathons(client: httpx.AsyncClient) -> list[dict]:
    try:
        res = await client.get(
            "https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&per_page=30&oppstatus=open",
            headers={"User-Agent": "CampusHive-App", "Accept": "application/json"},
        )
        if res.status_code != 200:
            return []
        raw_list = ((res.json().get("data") or {}).get("data") or [])[:30]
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
                    "thumbnailUrl": _normalize_thumb_url(
                        (item.get("banner_mobile") or {}).get("image_url")
                        or item.get("logoUrl2")
                    ),
                    "tags": ["Unstop", "India"],
                }
            )
        return items
    except Exception:
        return []


async def _fetch_hackerearth_hackathons(client: httpx.AsyncClient) -> list[dict]:
    try:
        res = await client.get(
            "https://www.hackerearth.com/chrome-extension/events/",
            headers={"User-Agent": "CampusHive-App", "Accept": "application/json"},
        )
        if res.status_code != 200:
            return []
        items = []
        for idx, item in enumerate((res.json().get("response") or [])[:30]):
            url = str(item.get("url") or "").strip()
            if not _is_safe_http_url(url):
                continue
            status = str(item.get("status") or "").upper()
            if status not in ("ONGOING", "UPCOMING"):
                continue
            end_utc = str(item.get("end_utc_tz") or "").strip()
            # Format: "2027-01-17 17:30:00+00:00" -> ISO 8601
            deadline_iso = ""
            if end_utc:
                try:
                    dt = datetime.fromisoformat(end_utc)
                    deadline_iso = dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                except ValueError:
                    deadline_iso = ""
            if not deadline_iso:
                deadline_iso = (datetime.now(timezone.utc) + timedelta(days=21)).strftime("%Y-%m-%dT23:59:59Z")
            end_label = str(item.get("end_date") or deadline_iso[:10]).strip()
            items.append(
                {
                    "id": f"he-{idx}-{abs(hash(url)) % 100000}",
                    "title": str(item.get("title") or "Hackathon").strip(),
                    "organizer": "HackerEarth",
                    "mode": "Online",
                    "region": "Online",
                    "location": "Online",
                    "deadlineIso": deadline_iso,
                    "deadlineLabel": end_label,
                    "prizePool": "Prizes & Hiring",
                    "url": url,
                    "thumbnailUrl": _normalize_thumb_url(
                        item.get("cover_image") or item.get("thumbnail")
                    ),
                    "tags": ["HackerEarth", "Online"],
                }
            )
        return items
    except Exception:
        return []


def _classify_mlh_region(loc: str) -> str:
    low = loc.lower()
    if any(
        k in low
        for k in (
            "india",
            "tamil nadu",
            "maharashtra",
            "punjab",
            "rajasthan",
            "kerala",
            "gujarat",
            "karnataka",
            "west bengal",
            "delhi",
            "telangana",
            "uttar pradesh",
            "bengaluru",
            "mumbai",
            "chennai",
            "pune",
            "jaipur",
            "kolkata",
            "hyderabad",
            "surat",
            "rajpura",
            "patiala",
            "thrissur",
        )
    ):
        return "India"
    if any(
        k in low
        for k in (
            "canada",
            "ontario",
            "quebec",
            "british columbia",
            "alberta",
            "toronto",
            "montreal",
            "waterloo",
            "vancouver",
            "ottawa",
            "oakville",
            "kingston",
            "oshawa",
            "hamilton, on",
            "london, on",
        )
    ):
        return "Canada"
    if any(
        k in low
        for k in (
            "uk",
            "united kingdom",
            "yorkshire",
            "bristol",
            "leeds",
            "germany",
            "france",
            "finland",
            "netherlands",
            "poland",
            "spain",
            "europe",
        )
    ):
        return "Europe"
    if any(k in low for k in ("singapore", "japan", "australia", "asia")):
        return "Asia-Pacific"
    return "USA"


def _parse_mlh_start_date(dates_str: str) -> tuple[str, str]:
    raw = (dates_str or "").strip()
    year_match = re.search(r"\b(20\d{2})\b", raw)
    year = year_match.group(1) if year_match else str(datetime.now(timezone.utc).year)
    first_part = re.split(r"[–-]", raw)[0].strip()
    if not re.search(r"\b20\d{2}\b", first_part):
        first_part = f"{first_part}, {year}"
    for fmt in ("%b %d, %Y", "%B %d, %Y"):
        try:
            dt = datetime.strptime(first_part, fmt).replace(
                hour=23, minute=59, second=59, tzinfo=timezone.utc
            )
            return dt.strftime("%Y-%m-%dT%H:%M:%SZ"), first_part
        except ValueError:
            continue
    future = (datetime.now(timezone.utc) + timedelta(days=21)).strftime("%Y-%m-%dT23:59:59Z")
    return future, raw[:40] or "Upcoming"


async def _fetch_mlh_hackathons(client: httpx.AsyncClient) -> list[dict]:
    try:
        year = datetime.now(timezone.utc).year
        season_year = year + 1 if datetime.now(timezone.utc).month >= 8 else year
        res = await client.get(
            f"https://www.mlh.com/seasons/{season_year}/events.md",
            headers={"User-Agent": "CampusHive-App", "Accept": "text/markdown, text/plain"},
            follow_redirects=True,
        )
        if res.status_code != 200:
            return []
        items = []
        row_re = re.compile(
            r"^\|\s*\[([^\]]+)\]\((https://[^)]+)\)\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|"
        )
        for line in res.text.splitlines():
            m = row_re.match(line.strip())
            if not m:
                continue
            title = m.group(1).replace("\\_", "_").strip()
            raw_url = m.group(2).strip()
            url = raw_url[:-3] if raw_url.endswith(".md") else raw_url
            if not _is_safe_http_url(url):
                continue
            dates_str = m.group(3).strip()
            loc = m.group(4).strip()
            fmt = m.group(5).strip().lower()
            is_online = "digital" in fmt or "online" in fmt or loc.lower() == "online"
            mode = "Online" if is_online else "Offline"
            region = "Online" if is_online else _classify_mlh_region(loc)
            deadline_iso, deadline_label = _parse_mlh_start_date(dates_str)
            slug = url.rstrip("/").split("/")[-1]
            items.append(
                {
                    "id": f"mlh-{slug}",
                    "title": title,
                    "organizer": "MLH",
                    "mode": mode,
                    "region": region,
                    "location": "Online" if is_online else loc,
                    "deadlineIso": deadline_iso,
                    "deadlineLabel": deadline_label,
                    "prizePool": "MLH Season",
                    "url": url,
                    "tags": ["MLH", "Online" if is_online else "In-person"],
                }
            )
            if len(items) >= 60:
                break
        return items
    except Exception:
        return []


@app.get("/api/hackathons")
async def list_hackathons(_: dict = Depends(require_user)):
    now_ts = datetime.now(timezone.utc).timestamp()
    cached_payload = _hackathons_cache.get("payload")
    if cached_payload is not None and now_ts < float(_hackathons_cache.get("expires_at", 0.0)):
        return cached_payload

    async with httpx.AsyncClient(timeout=6.0) as client:
        dp, df, us, he, mlh = await asyncio.gather(
            _fetch_devpost_hackathons(client),
            _fetch_devfolio_hackathons(client),
            _fetch_unstop_hackathons(client),
            _fetch_hackerearth_hackathons(client),
            _fetch_mlh_hackathons(client),
        )

    merged: list[dict] = []
    seen_urls: set[str] = set()
    seen_titles: set[str] = set()
    for item in (*df, *us, *he, *mlh, *dp):
        key = item["url"].lower()
        tkey = re.sub(r"[^a-z0-9]+", "", item["title"].lower())
        if key not in seen_urls and tkey not in seen_titles:
            seen_urls.add(key)
            seen_titles.add(tkey)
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


# ---------- Open Source Programs (Curated + Live Devfolio/Unstop Detection) ----------

_PROGRAMS_CACHE_TTL_SECONDS = 3600  # 1 hour
_programs_cache: dict[str, object] = {"expires_at": 0.0, "payload": None}

_CURATED_PROGRAMS: list[dict] = [
    {
        "id": "winter-of-code-6",
        "title": "Winter of Code (WoC)",
        "organizer": "GDG on Campus & Devfolio",
        "mode": "Online · Devfolio",
        "status": "Applications open",
        "timeline": "Dec – Feb",
        "stipend": "Swag & Mentorship",
        "description": "Beginner-friendly open-source mentorship program connecting students with curated OSS orgs over winter break.",
        "url": "https://devfolio.co",
        "keywords": ["winter of code", "woc 6", "woc 5", "woc 7"],
    },
    {
        "id": "nsoc",
        "title": "Nexus Spring of Code (NSoC)",
        "organizer": "Nexus Community",
        "mode": "Online · India",
        "status": "Seasonal",
        "timeline": "Mar – May",
        "stipend": "Swag, Certificates & Prizes",
        "description": "Student-led spring open-source contribution sprint focused on web, AI, and developer tooling repositories.",
        "url": "https://www.nsoc.in",
        "keywords": ["nexus spring of code", "nsoc"],
    },
    {
        "id": "resourcio-apertre",
        "title": "Resourcio / Apertre",
        "organizer": "Resourcio Community",
        "mode": "Online · India",
        "status": "Seasonal",
        "timeline": "Jan – Mar",
        "stipend": "Swag, Mentorship & Prizes",
        "description": "Open-source contribution program by Resourcio Community (Apertre) welcoming student contributors and mentors.",
        "url": "https://www.resourcio.in",
        "keywords": ["resourcio", "apertre"],
    },
    {
        "id": "gssoc",
        "title": "GirlScript Summer of Code (GSSoC)",
        "organizer": "GirlScript Foundation",
        "mode": "Online · India",
        "status": "Seasonal",
        "timeline": "May – Aug & Oct",
        "stipend": "Swag, Mentorship & Certificates",
        "description": "India's largest beginner-friendly 3-month open-source program with hundreds of curated student & community repos.",
        "url": "https://gssoc.girlscript.tech",
        "keywords": ["girlscript summer of code", "gssoc"],
    },
    {
        "id": "swoc",
        "title": "Social Winter of Code (SWoC)",
        "organizer": "Script Foundation",
        "mode": "Online · India",
        "status": "Seasonal",
        "timeline": "Jan – Mar",
        "stipend": "Swag & Mentorship",
        "description": "2-month winter open-source mentorship program pairing students with project maintainers for real-world PRs.",
        "url": "https://www.swoc.in",
        "keywords": ["social winter of code", "swoc"],
    },
    {
        "id": "kwoc",
        "title": "Kharagpur Winter of Code (KWoC)",
        "organizer": "KOSS, IIT Kharagpur",
        "mode": "Online · India",
        "status": "Seasonal",
        "timeline": "Nov – Dec",
        "stipend": "Certificates & Mentorship",
        "description": "5-week winter open-source program by IIT Kharagpur's Open Source Society to prepare students for GSoC.",
        "url": "https://kwoc.kossiitkgp.org",
        "keywords": ["kharagpur winter of code", "kwoc"],
    },
    {
        "id": "jwoc",
        "title": "JGEC Winter of Code (JWoC)",
        "organizer": "Developers' JGEC",
        "mode": "Online · West Bengal",
        "status": "Seasonal",
        "timeline": "Jan – Feb",
        "stipend": "Swag & Certificates",
        "description": "West Bengal student-run winter open-source mentorship program ideal for first-time contributors.",
        "url": "https://www.jwoc.in",
        "keywords": ["jgec winter of code", "jwoc"],
    },
    {
        "id": "hacktoberfest",
        "title": "Hacktoberfest",
        "organizer": "DigitalOcean & Appwrite",
        "mode": "Online · Global",
        "status": "Seasonal",
        "timeline": "Oct 1 – Oct 31",
        "stipend": "Digital Badges & Swag",
        "description": "Annual October global celebration of open source—merge 4+ quality PRs into participating GitHub/GitLab repos.",
        "url": "https://hacktoberfest.com",
        "keywords": ["hacktoberfest"],
    },
    {
        "id": "gsoc-2027",
        "title": "Google Summer of Code (GSoC)",
        "organizer": "Google Open Source",
        "mode": "Online · Global",
        "status": "Opens soon",
        "timeline": "Org list Feb · Student apps Mar–Apr",
        "stipend": "$1,500 – $6,000",
        "description": "12+ week paid open-source coding program. Start picking an org and merging PRs in December–January.",
        "url": "https://summerofcode.withgoogle.com",
        "keywords": ["google summer of code", "gsoc"],
    },
    {
        "id": "lfx-mentorship",
        "title": "LFX Mentorship (Spring Term)",
        "organizer": "Linux Foundation / CNCF",
        "mode": "Online · Global",
        "status": "Opens soon",
        "timeline": "Spring apps open Jan–Feb",
        "stipend": "$3,000 – $6,600",
        "description": "Work directly with Kubernetes, Prometheus, Meshery, and CNCF maintainers on production cloud-native codebases.",
        "url": "https://mentorship.lfx.linuxfoundation.org",
        "keywords": ["lfx mentorship"],
    },
    {
        "id": "outreachy",
        "title": "Outreachy Internships",
        "organizer": "Software Freedom Conservancy",
        "mode": "Online · Remote",
        "status": "Seasonal",
        "timeline": "May & Dec cohorts",
        "stipend": "$7,000",
        "description": "Paid remote internships in open source and open science for people subject to systemic bias and underrepresented groups.",
        "url": "https://www.outreachy.org",
        "keywords": ["outreachy"],
    },
    {
        "id": "mlh-fellowship",
        "title": "MLH Fellowship",
        "organizer": "Major League Hacking",
        "mode": "Online · Global",
        "status": "Applications open",
        "timeline": "Spring, Summer & Fall",
        "stipend": "Need-based stipend",
        "description": "12-week remote externship alternative where fellows contribute to major open-source projects in small pods.",
        "url": "https://fellowship.mlh.io",
        "keywords": ["mlh fellowship"],
    },
]


@app.get("/api/programs")
async def list_programs(_: dict = Depends(require_user)):
    now_ts = datetime.now(timezone.utc).timestamp()
    cached_payload = _programs_cache.get("payload")
    if cached_payload is not None and now_ts < float(_programs_cache.get("expires_at", 0.0)):
        return cached_payload

    # Reuse warm hackathon cache when available; otherwise probe Devfolio + Unstop
    live_events: list[dict] = []
    hack_cache = _hackathons_cache.get("payload")
    if isinstance(hack_cache, dict) and now_ts < float(_hackathons_cache.get("expires_at", 0.0)):
        live_events = list(hack_cache.get("hackathons") or [])
    else:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                df, us = await asyncio.gather(
                    _fetch_devfolio_hackathons(client),
                    _fetch_unstop_hackathons(client),
                )
            live_events = [*df, *us]
        except Exception:
            live_events = []

    programs_out: list[dict] = []
    live_matches = 0
    for base in _CURATED_PROGRAMS:
        entry = {k: v for k, v in base.items() if k != "keywords"}
        entry["thumbnailUrl"] = f"/thumbnails/programs/{base['id']}.jpg"
        entry["live"] = False
        keywords: list[str] = base.get("keywords", [])
        for ev in live_events:
            hay = f"{ev.get('title', '')} {ev.get('organizer', '')}".lower()
            if any(kw in hay for kw in keywords):
                entry["status"] = "Applications open"
                if ev.get("url"):
                    entry["url"] = ev["url"]
                if ev.get("deadlineLabel"):
                    entry["timeline"] = f"Closes {ev['deadlineLabel']}"
                entry["live"] = True
                live_matches += 1
                break
        programs_out.append(entry)

    result = {
        "live": live_matches > 0,
        "programs": programs_out,
        "syncedAt": datetime.now(timezone.utc).isoformat(),
    }
    _programs_cache["payload"] = result
    _programs_cache["expires_at"] = now_ts + _PROGRAMS_CACHE_TTL_SECONDS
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


_BOOK_ALLOWED_PREFIXES = (
    "Data_Science/",
    "cheatsheets/",
    "programming_language/",
    "questions/",
    "mechanical_engg/",
    "common/",
)


def _validate_book_path(path: str) -> str:
    clean = path.strip().lstrip("/")
    if (
        ".." in clean
        or not clean.lower().endswith(".pdf")
        or not any(clean.startswith(p) for p in _BOOK_ALLOWED_PREFIXES)
    ):
        raise HTTPException(status_code=400, detail="Invalid book path.")
    return clean


@app.get("/api/books/pdf")
async def stream_contributor_book_pdf(path: str = Query(..., min_length=5, max_length=300)):
    clean = _validate_book_path(path)
    from urllib.parse import quote
    encoded = "/".join(quote(seg) for seg in clean.split("/"))
    raw_url = f"https://gitlab.com/anikchand461/books/-/raw/main/{encoded}"

    client = httpx.AsyncClient(timeout=60.0, follow_redirects=True)
    req = client.build_request("GET", raw_url, headers={"User-Agent": "CampusHive/1.0"})
    resp = await client.send(req, stream=True)
    if resp.status_code != 200:
        await resp.aclose()
        await client.aclose()
        raise HTTPException(status_code=502, detail="Could not fetch PDF from GitLab.")

    async def iter_bytes():
        try:
            async for chunk in resp.aiter_bytes(chunk_size=65536):
                yield chunk
        finally:
            await resp.aclose()
            await client.aclose()

    headers = {
        "Content-Disposition": "inline",
        "Cache-Control": "public, max-age=86400",
    }
    return StreamingResponse(iter_bytes(), media_type="application/pdf", headers=headers)


@app.get("/api/books/viewer", response_class=HTMLResponse)
def contributor_book_viewer(path: str = Query(..., min_length=5, max_length=300)):
    clean = _validate_book_path(path)
    from html import escape
    from urllib.parse import quote

    title = escape(clean.split("/")[-1].replace(".pdf", "").replace("_", " ").replace("-", " "))
    pdf_url = f"/api/books/pdf?path={quote(clean)}"
    html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=3" />
<title>{title}</title>
<style>
  body {{ margin:0; background:#0b1219; color:#ebf2f8; font-family:system-ui,-apple-system,sans-serif; }}
  .bar {{ position:sticky; top:0; z-index:10; display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 14px; background:#162330; border-bottom:1px solid #30485e; }}
  .title {{ font-size:13px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }}
  .btn {{ background:#4598aa; color:#fff; text-decoration:none; padding:6px 12px; border-radius:999px; font-size:12px; font-weight:600; shrink:0; }}
  #status {{ text-align:center; padding:24px 16px; font-size:13px; color:#9db4c7; }}
  #pages {{ display:flex; flex-direction:column; align-items:center; gap:12px; padding:12px 8px 40px; }}
  canvas {{ max-width:100%; height:auto; border-radius:8px; box-shadow:0 8px 24px rgba(0,0,0,0.45); background:#fff; }}
</style>
</head>
<body>
  <div class="bar">
    <div class="title">{title}</div>
    <a class="btn" href="{pdf_url}" download>Download</a>
  </div>
  <div id="status">Loading PDF pages...</div>
  <div id="pages"></div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const status = document.getElementById("status");
    const pagesEl = document.getElementById("pages");
    pdfjsLib.getDocument("{pdf_url}").promise.then(async (pdf) => {{
      status.textContent = pdf.numPages + " pages";
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const maxRender = Math.min(pdf.numPages, 40);
      for (let i = 1; i <= maxRender; i++) {{
        const page = await pdf.getPage(i);
        const vp1 = page.getViewport({{ scale: 1 }});
        const targetW = Math.min(window.innerWidth - 16, 860);
        const scale = (targetW / vp1.width) * dpr;
        const vp = page.getViewport({{ scale }});
        const c = document.createElement("canvas");
        c.width = vp.width;
        c.height = vp.height;
        c.style.width = targetW + "px";
        pagesEl.appendChild(c);
        await page.render({{ canvasContext: c.getContext("2d"), viewport: vp }}).promise;
      }}
      if (pdf.numPages > maxRender) {{
        const more = document.createElement("div");
        more.style.cssText = "padding:16px;font-size:12px;color:#9db4c7;";
        more.textContent = "Showing first " + maxRender + " of " + pdf.numPages + " pages. Tap Download for the full PDF.";
        pagesEl.appendChild(more);
      }}
    }}).catch((err) => {{
      status.textContent = "Could not render inline (" + (err && err.message ? err.message : "error") + "). Tap Download above.";
    }});
  </script>
</body>
</html>"""
    return HTMLResponse(content=html)


# ---------- Cross-Device Saved Bookmarks Sync ----------


class SavedBookmarkPayload(BaseModel):
    key: str
    kind: str
    title: str
    subtitle: str = ""
    url: str = ""
    meta: str | None = None


class SavedPayload(BaseModel):
    savedSlugs: list[str] = []
    savedBookmarks: list[SavedBookmarkPayload] = []


@app.get("/api/saved")
def get_saved(user: dict = Depends(require_user)):
    email = user["email"].strip().lower()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT saved_slugs, saved_bookmarks, updated_at FROM user_saved WHERE LOWER(email) = LOWER(?)",
            (email,),
        ).fetchone()
    if not row:
        return {"savedSlugs": [], "savedBookmarks": [], "updatedAt": None}
    try:
        slugs = json.loads(row["saved_slugs"] or "[]")
    except Exception:
        slugs = []
    try:
        bookmarks = json.loads(row["saved_bookmarks"] or "[]")
    except Exception:
        bookmarks = []
    return {
        "savedSlugs": slugs if isinstance(slugs, list) else [],
        "savedBookmarks": bookmarks if isinstance(bookmarks, list) else [],
        "updatedAt": row["updated_at"],
    }


@app.put("/api/saved")
def put_saved(payload: SavedPayload, user: dict = Depends(require_user)):
    email = user["email"].strip().lower()
    now = datetime.now(timezone.utc).isoformat()
    slugs = []
    seen_slugs = set()
    for s in payload.savedSlugs[:300]:
        val = str(s).strip()
        if val and val not in seen_slugs:
            seen_slugs.add(val)
            slugs.append(val)

    bookmarks = []
    seen_keys = set()
    for b in payload.savedBookmarks[:300]:
        key = b.key.strip()
        if not key or key in seen_keys:
            continue
        seen_keys.add(key)
        bookmarks.append(
            {
                "key": key,
                "kind": b.kind.strip() or "pyq",
                "title": b.title.strip()[:200],
                "subtitle": b.subtitle.strip()[:240],
                "url": b.url.strip()[:500] if _is_safe_http_url(b.url.strip()) else "",
                "meta": b.meta.strip()[:120] if b.meta else None,
            }
        )

    slugs_json = json.dumps(slugs)
    bookmarks_json = json.dumps(bookmarks)
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT email FROM user_saved WHERE LOWER(email) = LOWER(?)",
            (email,),
        ).fetchone()
        if existing:
            conn.execute(
                "UPDATE user_saved SET saved_slugs = ?, saved_bookmarks = ?, updated_at = ? WHERE LOWER(email) = LOWER(?)",
                (slugs_json, bookmarks_json, now, email),
            )
        else:
            conn.execute(
                "INSERT INTO user_saved (email, saved_slugs, saved_bookmarks, updated_at) VALUES (?, ?, ?, ?)",
                (email, slugs_json, bookmarks_json, now),
            )
    return {"savedSlugs": slugs, "savedBookmarks": bookmarks, "updatedAt": now}


# ---------- Fuzzy & Full-Text Search (Postgres pg_trgm + FTS) ----------


@app.get("/api/search")
def search_archive(
    q: str = Query(default="", max_length=120),
    limit: int = Query(default=25, ge=1, le=100),
    _: dict = Depends(require_user),
):
    query = q.strip()
    if not query:
        return {"pyqs": [], "submissions": []}

    like_pat = f"%{query.lower()}%"
    with get_connection() as conn:
        if DATABASE_URL:
            try:
                pyq_rows = conn.execute(
                    """
                    SELECT *,
                        GREATEST(
                            similarity(LOWER(COALESCE(code, '') || ' ' || COALESCE(subject, '') || ' ' || COALESCE(college, '')), LOWER(?)),
                            ts_rank(
                                to_tsvector('english', COALESCE(code, '') || ' ' || COALESCE(subject, '') || ' ' || COALESCE(college, '') || ' ' || COALESCE(branch, '')),
                                plainto_tsquery('english', ?)
                            )
                        ) AS rank_score
                    FROM pyqs
                    WHERE COALESCE(status, 'approved') = 'approved'
                      AND (
                          LOWER(COALESCE(code, '') || ' ' || COALESCE(subject, '') || ' ' || COALESCE(college, '') || ' ' || COALESCE(branch, '')) LIKE ?
                          OR LOWER(COALESCE(code, '') || ' ' || COALESCE(subject, '') || ' ' || COALESCE(college, '')) % LOWER(?)
                          OR to_tsvector('english', COALESCE(code, '') || ' ' || COALESCE(subject, '') || ' ' || COALESCE(college, '') || ' ' || COALESCE(branch, '')) @@ plainto_tsquery('english', ?)
                      )
                    ORDER BY rank_score DESC, updated_at DESC
                    LIMIT ?
                    """,
                    (query, query, like_pat, query, query, limit),
                ).fetchall()
                sub_rows = conn.execute(
                    """
                    SELECT *,
                        GREATEST(
                            similarity(LOWER(COALESCE(title, '') || ' ' || COALESCE(note, '') || ' ' || COALESCE(shelf, '')), LOWER(?)),
                            ts_rank(
                                to_tsvector('english', COALESCE(title, '') || ' ' || COALESCE(note, '') || ' ' || COALESCE(shelf, '')),
                                plainto_tsquery('english', ?)
                            )
                        ) AS rank_score
                    FROM submissions
                    WHERE status = 'approved'
                      AND (
                          LOWER(COALESCE(title, '') || ' ' || COALESCE(note, '') || ' ' || COALESCE(shelf, '')) LIKE ?
                          OR LOWER(COALESCE(title, '') || ' ' || COALESCE(note, '') || ' ' || COALESCE(shelf, '')) % LOWER(?)
                          OR to_tsvector('english', COALESCE(title, '') || ' ' || COALESCE(note, '') || ' ' || COALESCE(shelf, '')) @@ plainto_tsquery('english', ?)
                      )
                    ORDER BY rank_score DESC, created_at DESC
                    LIMIT ?
                    """,
                    (query, query, like_pat, query, query, limit),
                ).fetchall()
                return {
                    "engine": "postgres_trgm_fts",
                    "pyqs": [_row_to_pyq(r) for r in pyq_rows],
                    "submissions": [_row_to_submission(r) for r in sub_rows],
                }
            except Exception:
                pass

        pyq_rows = conn.execute(
            """
            SELECT * FROM pyqs
            WHERE COALESCE(status, 'approved') = 'approved'
              AND LOWER(COALESCE(code, '') || ' ' || COALESCE(subject, '') || ' ' || COALESCE(college, '') || ' ' || COALESCE(branch, '')) LIKE ?
            ORDER BY updated_at DESC
            LIMIT ?
            """,
            (like_pat, limit),
        ).fetchall()
        sub_rows = conn.execute(
            """
            SELECT * FROM submissions
            WHERE status = 'approved'
              AND LOWER(COALESCE(title, '') || ' ' || COALESCE(note, '') || ' ' || COALESCE(shelf, '')) LIKE ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (like_pat, limit),
        ).fetchall()
    return {
        "engine": "sqlite_like",
        "pyqs": [_row_to_pyq(r) for r in pyq_rows],
        "submissions": [_row_to_submission(r) for r in sub_rows],
    }
