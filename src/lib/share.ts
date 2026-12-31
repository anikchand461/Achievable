"use client";

export interface SharePayload {
  title: string;
  path: string;
}

export async function shareCampusHiveLink({
  title,
  path,
}: SharePayload): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  if (typeof window === "undefined") return "failed";
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const shareUrl = `${window.location.origin}${normalizedPath}`;

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title,
        text: `Check out "${title}" on CampusHive`,
        url: shareUrl,
      });
      return "shared";
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  try {
    await navigator.clipboard.writeText(shareUrl);
    return "copied";
  } catch {
    return "failed";
  }
}
