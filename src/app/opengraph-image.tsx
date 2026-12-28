import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  const logoBytes = fs.readFileSync(
    path.join(process.cwd(), "public", "campushive-logo-dark.png")
  );
  const logoSrc = `data:image/png;base64,${logoBytes.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #0b0d12 0%, #12151b 60%, #1d1a14 100%)",
          color: "#e8ecf2",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoSrc}
            alt="CampusHive"
            height={56}
            style={{ objectFit: "contain" }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
            }}
          >
            Resources worth your time, hand-picked.
          </div>
          <div style={{ fontSize: "28px", color: "#a8b1bf" }}>
            Courses, sheets, tools, hackathons &amp; campus tools for devs.
          </div>
        </div>

        <div style={{ fontSize: "22px", color: "#7dd3fc" }}>
          Free · Freemium · Worth-it Paid
        </div>
      </div>
    ),
    { ...size }
  );
}
