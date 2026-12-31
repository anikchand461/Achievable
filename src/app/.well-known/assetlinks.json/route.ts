import { NextResponse } from "next/server";

export async function GET() {
  const raw = process.env.ANDROID_SHA256_FINGERPRINT ?? "";
  const fingerprints = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const statement = {
    relation: ["delegate_permission/common.handle_all_urls"],
    target: {
      namespace: "android_app",
      package_name: "com.campushive.app",
      sha256_cert_fingerprints: fingerprints,
    },
  };

  return NextResponse.json([statement], {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
