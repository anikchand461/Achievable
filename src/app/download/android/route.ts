import { getLatestAndroidRelease } from "@/lib/android-release";

/**
 * Always redirects to the newest published APK across all release repos
 * so visiting /download/android downloads the latest build with no cache.
 */
export async function GET() {
  const release = await getLatestAndroidRelease();
  return new Response(null, {
    status: 302,
    headers: {
      Location: release.apkUrl,
      "Cache-Control": "no-store",
    },
  });
}
