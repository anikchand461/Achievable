import os
from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
# Load .env.local first (if present), then .env, while preserving explicit process env vars
load_dotenv(ROOT_DIR / ".env.local", override=False)
load_dotenv(ROOT_DIR / ".env", override=False)

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
FRONTEND_URL = (
    os.getenv("FRONTEND_URL") or os.getenv("NEXTAUTH_URL") or "http://localhost:3000"
).rstrip("/")
_DEFAULT_DEV_SECRET = "campushive-dev-secret-change-me"
SESSION_SECRET = os.getenv("NEXTAUTH_SECRET", _DEFAULT_DEV_SECRET).strip()
if FRONTEND_URL.startswith("https://") and (
    not SESSION_SECRET or SESSION_SECRET == _DEFAULT_DEV_SECRET or len(SESSION_SECRET) < 32
):
    raise RuntimeError(
        "NEXTAUTH_SECRET must be set to a strong (>=32 char) random value in production."
    )
ADMIN_EMAIL_RAW = os.getenv("ADMIN_EMAIL", "")
FEEDBACK_TO_EMAIL = (
    os.getenv("FEEDBACK_TO_EMAIL", "").strip()
    or next((e.strip() for e in ADMIN_EMAIL_RAW.split(",") if e.strip()), "")
)
SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
SMTP_PORT = int(os.getenv("SMTP_PORT", "465").strip() or "465")
SMTP_USER = os.getenv("SMTP_USER", "").strip()
SMTP_PASS = os.getenv("SMTP_PASS", "").strip()
RESEND_API_KEY = os.getenv("RESEND_API_KEY", "").strip()
RESEND_FROM_EMAIL = os.getenv(
    "RESEND_FROM_EMAIL", "CampusHive <onboarding@resend.dev>"
).strip()
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
DATA_DIR = ROOT_DIR / ".data"
DB_PATH = DATA_DIR / "campushive.db"

SESSION_COOKIE_NAME = "campushive_session"
SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7  # 7 days


PROTECTED_ADMIN_EMAILS = {
    "sujitkrishna2006@gmail.com",
    "anikchand461@gmail.com",
}


def is_google_auth_configured() -> bool:
    return bool(GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET)


def is_owner_email(email: str | None) -> bool:
    if not email:
        return False
    normalized = email.strip().lower()
    allowed = {
        item.strip().lower()
        for item in ADMIN_EMAIL_RAW.split(",")
        if item.strip()
    } | PROTECTED_ADMIN_EMAILS
    return normalized in allowed


def is_protected_admin_email(email: str | None) -> bool:
    if not email:
        return False
    return email.strip().lower() in PROTECTED_ADMIN_EMAILS or is_owner_email(email)
