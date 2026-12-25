import type { NextConfig } from "next";

const rawBackendUrl = process.env.BACKEND_URL?.trim();

if (
  process.env.VERCEL === "1" &&
  (!rawBackendUrl ||
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(rawBackendUrl))
) {
  throw new Error(
    "BACKEND_URL must be set to your public FastAPI backend URL on Vercel (not localhost/127.0.0.1, which triggers DNS_HOSTNAME_RESOLVED_PRIVATE)."
  );
}

const backendUrl = (rawBackendUrl || "http://127.0.0.1:8000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      // beforeFiles ensures all /api/* traffic reaches FastAPI even if Next.js route files exist.
      beforeFiles: [
        {
          source: "/api/:path*",
          destination: `${backendUrl}/api/:path*`,
        },
      ],
    };
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
