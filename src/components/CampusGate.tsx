"use client";

import { useEffect, useState } from "react";
import { signIn, useSession } from "@/components/AuthProvider";
import { Lock, ShieldAlert } from "lucide-react";
import type { TrackedUser } from "@/lib/users-store";

export function CampusGate({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const [profile, setProfile] = useState<TrackedUser | null>(null);
  const [loadedEmail, setLoadedEmail] = useState<string | null>(null);

  const userEmail = session?.user?.email ?? null;

  useEffect(() => {
    if (status === "loading" || !userEmail) return;

    fetch("/api/users?me=1")
      .then((r) => r.json())
      .then((d) => setProfile(d.user ?? null))
      .catch(() => {})
      .finally(() => setLoadedEmail(userEmail));
  }, [userEmail, status]);

  const loadingProfile = status === "loading" || (Boolean(userEmail) && loadedEmail !== userEmail);

  if (loadingProfile) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center text-sm text-muted-foreground">
        Checking campus student access...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-3xl bg-surface p-8 shadow-[var(--shadow-card)] space-y-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-honey-soft text-honey-text">
            <Lock className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              PYQ Hub For All
            </h1>
            <p className="text-sm text-muted-foreground">
              Sign in with Google to access PYQs, activity tracker, and SGPA
              tools.
            </p>
          </div>
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: "/campus" })}
            className="btn-hive w-full py-3 text-sm cursor-pointer"
          >
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  if (session.user.isOwner) {
    return <>{children}</>;
  }

  if (profile?.verificationStatus === "blocked") {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-3xl bg-surface p-8 shadow-[var(--shadow-card)] space-y-3 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-rose-500" />
          <h1 className="text-xl font-semibold">Access Restricted</h1>
          <p className="text-sm text-muted-foreground">
            Your account ({session.user.email}) has been blocked by the hub
            administrator.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
