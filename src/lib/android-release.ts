import { cacheLife } from "next/cache";

export const ANDROID_RELEASE_REPOS = [
  "anikchand461/Achievable",
  "sujitkr268/Achievable",
] as const;

export const ANDROID_APK_NAME = "CampusHive.apk";
export const ANDROID_DOWNLOAD_PATH = "/download/android";
export const ANDROID_RELEASES_URL =
  "https://github.com/anikchand461/Achievable/releases";
export const ANDROID_FALLBACK_APK_URL = `https://github.com/anikchand461/Achievable/releases/latest/download/${ANDROID_APK_NAME}`;

export type AndroidReleaseInfo = {
  version: string | null;
  apkUrl: string;
  releaseUrl: string;
  sizeBytes: number | null;
  publishedAt: string | null;
  sourceRepo: string | null;
};

type GithubReleasePayload = {
  tag_name?: string;
  html_url?: string;
  published_at?: string;
  assets?: Array<{
    name?: string;
    browser_download_url?: string;
    size?: number;
  }>;
};

function parseSemver(tag?: string | null): [number, number, number] {
  if (!tag) return [0, 0, 0];
  const clean = tag.trim().replace(/^v/i, "").split(/[-+]/)[0] ?? "";
  const parts = clean.split(".");
  return [
    Number.parseInt(parts[0] ?? "0", 10) || 0,
    Number.parseInt(parts[1] ?? "0", 10) || 0,
    Number.parseInt(parts[2] ?? "0", 10) || 0,
  ];
}

function isNewerSemver(candidate: string | null, current: string | null): boolean {
  if (!candidate) return false;
  if (!current) return true;
  const a = parseSemver(candidate);
  const b = parseSemver(current);
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

/**
 * Resolve the latest published Android APK from GitHub Releases across all repos.
 * Cached for a few minutes so the website always points at the newest build.
 */
export async function getLatestAndroidRelease(): Promise<AndroidReleaseInfo> {
  "use cache";
  cacheLife("minutes");

  const candidates = await Promise.all(
    ANDROID_RELEASE_REPOS.map(async (repo): Promise<AndroidReleaseInfo | null> => {
      try {
        const response = await fetch(
          `https://api.github.com/repos/${repo}/releases/latest`,
          {
            headers: {
              Accept: "application/vnd.github+json",
              "User-Agent": "CampusHive-Web",
            },
          }
        );
        if (!response.ok) return null;

        const payload = (await response.json()) as GithubReleasePayload;
        const apk = payload.assets?.find(
          (asset) =>
            asset.name?.toLowerCase().endsWith(".apk") &&
            Boolean(asset.browser_download_url)
        );

        if (!apk?.browser_download_url) return null;

        return {
          version: payload.tag_name ?? null,
          apkUrl: apk.browser_download_url,
          releaseUrl:
            payload.html_url ?? `https://github.com/${repo}/releases/latest`,
          sizeBytes: typeof apk.size === "number" ? apk.size : null,
          publishedAt: payload.published_at ?? null,
          sourceRepo: repo,
        };
      } catch {
        return null;
      }
    })
  );

  let best: AndroidReleaseInfo | null = null;
  for (const candidate of candidates) {
    if (!candidate) continue;
    if (!best || isNewerSemver(candidate.version, best.version)) {
      best = candidate;
    }
  }

  if (best) return best;

  return {
    version: null,
    apkUrl: ANDROID_FALLBACK_APK_URL,
    releaseUrl: ANDROID_RELEASES_URL,
    sizeBytes: null,
    publishedAt: null,
    sourceRepo: null,
  };
}
