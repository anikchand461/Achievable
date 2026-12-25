import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { recordUserLogin } from "./users-store";

export const isGoogleAuthConfigured = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
);

/**
 * Checks whether an email matches the configured owner email(s) in ADMIN_EMAIL.
 */
export function isOwnerEmail(email?: string | null): boolean {
  const configured = process.env.ADMIN_EMAIL;
  if (!configured || !email) return false;
  const normalized = email.trim().toLowerCase();
  return configured
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .includes(normalized);
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "missing-google-client-id",
      clientSecret:
        process.env.GOOGLE_CLIENT_SECRET ?? "missing-google-client-secret",
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET ?? "achievable-dev-secret-change-me",
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user }) {
      if (user.email) {
        await recordUserLogin({
          email: user.email,
          name: user.name,
          image: user.image,
        });
      }
      return true;
    },
  },
};
