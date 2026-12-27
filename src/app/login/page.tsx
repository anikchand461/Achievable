import type { Metadata } from "next";
import { LoginClient } from "@/components/LoginClient";
import { AppDownload } from "@/components/AppDownload";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in with Google to CampusHive.",
};

export default function LoginPage() {
  const configured = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );

  return (
    <div className="mx-auto max-w-lg space-y-6 px-4 py-10 sm:px-6 sm:py-16">
      <LoginClient configured={configured} />
      <AppDownload variant="compact" />
    </div>
  );
}
