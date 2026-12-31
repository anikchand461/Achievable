from datetime import datetime, timezone
import secrets
from urllib.parse import quote, urlencode, urlparse

import httpx
from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer

from config import (
    FRONTEND_URL,
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    SESSION_COOKIE_NAME,
    SESSION_MAX_AGE_SECONDS,
    SESSION_SECRET,
    is_google_auth_configured,
    is_owner_email,
)
from db import get_connection

router = APIRouter(prefix="/api/auth", tags=["auth"])
serializer = URLSafeTimedSerializer(SESSION_SECRET, salt="campushive-auth")


def create_session_token(user: dict) -> str:
    return serializer.dumps(
        {
            "email": user["email"],
            "name": user.get("name") or "",
            "image": user.get("image"),
        }
    )


def decode_session_token(token: str) -> dict | None:
    try:
        data = serializer.loads(token, max_age=SESSION_MAX_AGE_SECONDS)
        if not isinstance(data, dict) or not data.get("email"):
            return None
        return data
    except (BadSignature, SignatureExpired):
        return None


def _is_safe_relative_path(path: str | None) -> bool:
    if not path or not isinstance(path, str):
        return False
    if not path.startswith("/") or path.startswith("//") or path.startswith("/\\"):
        return False
    return "\r" not in path and "\n" not in path


def _is_safe_mobile_redirect(url: str | None) -> bool:
    if not url or not isinstance(url, str):
        return False
    if "\r" in url or "\n" in url:
        return False
    try:
        parsed = urlparse(url)
    except ValueError:
        return False
    return (
        parsed.scheme == "http"
        and parsed.hostname in ("127.0.0.1", "localhost")
        and parsed.port is not None
    )


def _extract_token(request: Request) -> str | None:
    auth_header = request.headers.get("authorization") or ""
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
        if token:
            return token
    return request.cookies.get(SESSION_COOKIE_NAME)


_VERIFICATION_CACHE_TTL_S = 60.0
_verification_cache: dict[str, tuple[str, str | None, str | None, str | None, float]] = {}


def invalidate_user_cache(email: str) -> None:
    _verification_cache.pop(email.strip().lower(), None)


def get_current_user(request: Request) -> dict | None:
    token = _extract_token(request)
    if not token:
        return None
    user = decode_session_token(token)
    if not user:
        return None

    email_key = user["email"].strip().lower()
    now_ts = datetime.now(timezone.utc).timestamp()
    cached = _verification_cache.get(email_key)
    if cached and now_ts < cached[4]:
        verification_status, db_image, roll_number, college = cached[0], cached[1], cached[2], cached[3]
    else:
        with get_connection() as conn:
            row = conn.execute(
                "SELECT verification_status, image, roll_number, college FROM users WHERE LOWER(email) = LOWER(?)",
                (user["email"],),
            ).fetchone()
        if not row:
            _verification_cache.pop(email_key, None)
            if not is_owner_email(user["email"]):
                return None
            verification_status = "verified"
            db_image = user.get("image")
            roll_number = None
            college = None
        else:
            verification_status = row["verification_status"]
            db_image = row["image"] or user.get("image")
            roll_number = row["roll_number"]
            college = row["college"]
            if len(_verification_cache) > 500:
                _verification_cache.clear()
            _verification_cache[email_key] = (
                verification_status,
                db_image,
                roll_number,
                college,
                now_ts + _VERIFICATION_CACHE_TTL_S,
            )

    is_owner = is_owner_email(user["email"])
    if not is_owner and verification_status == "blocked":
        return None
    user["isOwner"] = is_owner
    user["verificationStatus"] = verification_status
    user["rollNumber"] = roll_number or None
    user["college"] = college or None
    if db_image:
        user["image"] = db_image
    return user


def require_user(request: Request) -> dict:
    user = get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in with Google first.")
    return user


def require_owner(request: Request) -> dict:
    user = get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Unauthorized.")
    if not is_owner_email(user["email"]):
        raise HTTPException(status_code=403, detail="Forbidden.")
    return user


def _record_user_login(email: str, name: str | None, image: str | None) -> None:
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM users WHERE LOWER(email) = LOWER(?)", (email,)
        ).fetchone()

        if existing:
            # Keep user's custom uploaded DP if they set one; otherwise sync Gmail photo.
            existing_img = existing["image"] or ""
            next_img = (
                existing_img
                if existing_img.startswith("data:image/")
                else (image or existing_img)
            )
            conn.execute(
                """
                UPDATE users
                SET name = ?, image = ?, login_count = login_count + 1, last_login_at = ?
                WHERE id = ?
                """,
                (
                    name or existing["name"],
                    next_img,
                    now,
                    existing["id"],
                ),
            )
            invalidate_user_cache(email)
            return

        user_id = f"{int(datetime.now(timezone.utc).timestamp() * 1000)}-{secrets.token_hex(3)}"
        conn.execute(
            """
            INSERT INTO users (
                id, email, name, image, verification_status,
                login_count, first_login_at, last_login_at
            ) VALUES (?, ?, ?, ?, 'unverified', 1, ?, ?)
            """,
            (
                user_id,
                email,
                name or email.split("@")[0],
                image,
                now,
                now,
            ),
        )


@router.get("/google")
def google_login(callbackUrl: str = "/", mobile_redirect: str | None = None):
    if not is_google_auth_configured():
        raise HTTPException(
            status_code=500,
            detail="Google OAuth credentials are not configured in .env.local.",
        )

    safe_callback = callbackUrl if _is_safe_relative_path(callbackUrl) else "/"
    safe_mobile = mobile_redirect if _is_safe_mobile_redirect(mobile_redirect) else None
    state = serializer.dumps(
        {
            "callbackUrl": safe_callback,
            "mobileRedirect": safe_mobile,
            "nonce": secrets.token_hex(8),
        }
    )
    redirect_uri = f"{FRONTEND_URL}/api/auth/callback/google"

    params = urlencode(
        {
            "client_id": GOOGLE_CLIENT_ID,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": "openid email profile",
            "access_type": "online",
            "prompt": "select_account",
            "state": state,
        }
    )
    return RedirectResponse(f"https://accounts.google.com/o/oauth2/v2/auth?{params}")


@router.get("/callback/google")
async def google_callback(code: str | None = None, state: str | None = None, error: str | None = None):
    if error or not code or not state:
        return RedirectResponse(f"{FRONTEND_URL}/login?error=oauth_failed")

    try:
        state_data = serializer.loads(state, max_age=600)
        callback_url = state_data.get("callbackUrl", "/")
        if not _is_safe_relative_path(callback_url):
            callback_url = "/"
        mobile_redirect = state_data.get("mobileRedirect")
        if not _is_safe_mobile_redirect(mobile_redirect):
            mobile_redirect = None
    except (BadSignature, SignatureExpired):
        return RedirectResponse(f"{FRONTEND_URL}/login?error=invalid_state")

    def _error_redirect(err_code: str) -> RedirectResponse:
        if mobile_redirect:
            sep = "&" if "?" in mobile_redirect else "?"
            return RedirectResponse(f"{mobile_redirect}{sep}error={quote(err_code)}")
        return RedirectResponse(f"{FRONTEND_URL}/login?error={quote(err_code)}")

    redirect_uri = f"{FRONTEND_URL}/api/auth/callback/google"

    async with httpx.AsyncClient(timeout=10.0) as client:
        token_res = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": GOOGLE_CLIENT_ID,
                "client_secret": GOOGLE_CLIENT_SECRET,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
            },
        )
        if token_res.status_code != 200:
            return _error_redirect("token_exchange_failed")

        access_token = token_res.json().get("access_token")
        if not access_token:
            return _error_redirect("missing_token")

        userinfo_res = await client.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if userinfo_res.status_code != 200:
            return _error_redirect("userinfo_failed")

        profile = userinfo_res.json()

    email = profile.get("email")
    if not email:
        return _error_redirect("missing_email")

    name = profile.get("name")
    image = profile.get("picture")
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT verification_status FROM users WHERE LOWER(email) = LOWER(?)",
            (email,),
        ).fetchone()
    if existing and existing["verification_status"] == "blocked" and not is_owner_email(email):
        response = _error_redirect("blocked")
        response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
        return response

    _record_user_login(email=email, name=name, image=image)

    session_token = create_session_token({"email": email, "name": name, "image": image})
    if mobile_redirect:
        sep = "&" if "?" in mobile_redirect else "?"
        return RedirectResponse(f"{mobile_redirect}{sep}token={quote(session_token)}")

    response = RedirectResponse(f"{FRONTEND_URL}{callback_url}")
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=session_token,
        httponly=True,
        samesite="lax",
        secure=FRONTEND_URL.startswith("https://"),
        max_age=SESSION_MAX_AGE_SECONDS,
        path="/",
    )
    return response


@router.get("/me")
def me(request: Request):
    return {"user": get_current_user(request)}


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    return {"ok": True}
