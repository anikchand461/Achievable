import { ANDROID_FALLBACK_APK_URL } from "@/lib/android-release";

/**
 * Always redirects to GitHub's "latest release" APK alias so visiting
 * /download/android downloads the newest build automatically with no cache.
 */
export async function GET() {
  return new Response(null, {
    status: 302,
    headers: {
      Location: ANDROID_FALLBACK_APK_URL,
      "Cache-Control": "no-store",
    },
  });
}
