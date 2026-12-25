import type { Metadata } from "next";
import { LoginClient } from "@/components/LoginClient";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in with Google to CampusHive.",
};

export default function LoginPage() {
  const configured = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <LoginClient configured={configured} />
    </div>
  );
}
