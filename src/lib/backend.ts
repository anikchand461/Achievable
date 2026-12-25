const DEFAULT_BACKEND_URL = "http://127.0.0.1:8000";

/**
 * Returns the FastAPI backend base URL without a trailing slash.
 */
export function getBackendUrl(): string {
  return (process.env.BACKEND_URL ?? DEFAULT_BACKEND_URL).replace(/\/$/, "");
}
