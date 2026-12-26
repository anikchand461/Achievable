import {
  ANDROID_APK_NAME,
  ANDROID_DOWNLOAD_PATH,
  getLatestAndroidRelease,
} from "@/lib/android-release";

/** Release metadata used by the frontend download card. */
export async function GET() {
  const release = await getLatestAndroidRelease();

  return Response.json({
    version: release.version,
    downloadUrl: ANDROID_DOWNLOAD_PATH,
    releaseUrl: release.releaseUrl,
    sizeBytes: release.sizeBytes,
    publishedAt: release.publishedAt,
    fileName: ANDROID_APK_NAME,
  });
}
