const DEFAULT_BACKEND_URL =
  process.env.VERCEL === "1"
    ? "https://campushive-8xrs.onrender.com"
    : "http://127.0.0.1:8000";

/**
 * Returns the FastAPI backend base URL without a trailing slash.
 */
export function getBackendUrl(): string {
  const configured = process.env.BACKEND_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  return DEFAULT_BACKEND_URL;
}
