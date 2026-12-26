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

/**
 * Resolve the latest published Android APK from GitHub Releases.
 * Cached for an hour so the website always points at the newest build
 * without repeatedly hitting the GitHub API.
 */
export async function getLatestAndroidRelease(): Promise<AndroidReleaseInfo> {
  "use cache";
  cacheLife("hours");

  for (const repo of ANDROID_RELEASE_REPOS) {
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
      if (!response.ok) continue;

      const payload = (await response.json()) as GithubReleasePayload;
      const apk = payload.assets?.find(
        (asset) =>
          asset.name?.toLowerCase().endsWith(".apk") &&
          Boolean(asset.browser_download_url)
      );

      if (!apk?.browser_download_url) continue;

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
      // Try the next release repo, then fall back to GitHub's latest alias.
    }
  }

  return {
    version: null,
    apkUrl: ANDROID_FALLBACK_APK_URL,
    releaseUrl: ANDROID_RELEASES_URL,
    sizeBytes: null,
    publishedAt: null,
    sourceRepo: null,
  };
}
