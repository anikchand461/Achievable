"use client";

import { FormEvent, useEffect, useState } from "react";
import { signIn, useSession } from "@/components/AuthProvider";
import { CheckCircle2, GraduationCap, Lock, ShieldAlert } from "lucide-react";
import { HIT_BRANCHES } from "@/data/makaut";
import type { HitProgramType, TrackedUser } from "@/lib/users-store";

export function CampusGate({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const [profile, setProfile] = useState<TrackedUser | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [university, setUniversity] = useState("");
  const [college, setCollege] = useState("");
  const [programType, setProgramType] =
    useState<HitProgramType>("B.Tech (MAKAUT)");
  const [branch, setBranch] = useState<string>("CSE");
  const [rollNumber, setRollNumber] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user?.email) {
      setLoadingProfile(false);
      return;
    }

    fetch("/api/users?me=1")
      .then((r) => r.json())
      .then((d) => setProfile(d.user ?? null))
      .catch(() => {})
      .finally(() => setLoadingProfile(false));
  }, [session, status]);

  const handleCheckIn = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ university, college, programType, branch, rollNumber }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail ?? data.error ?? "Could not verify roll number.");
      } else {
        setProfile(data.user);
      }
    } catch {
      setError("Network error while verifying roll number.");
    } finally {
      setSubmitting(false);
    }
  };

  if (status === "loading" || loadingProfile) {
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
              Campus Student Hub
            </h1>
            <p className="text-sm text-muted-foreground">
              Sign in with Google and enter your university roll number to
              access PYQs, activity tracker, and SGPA tools.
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

  if (profile?.verificationStatus !== "verified") {
    return (
      <div className="mx-auto max-w-lg px-4 py-14">
        <form
          onSubmit={handleCheckIn}
          className="rounded-3xl bg-surface p-7 sm:p-8 shadow-[var(--shadow-card)] space-y-5"
        >
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-honey-soft px-3 py-1 text-xs font-medium text-honey-text">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Campus Check-In</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Verify your University Roll Number
            </h1>
            <p className="text-sm text-muted-foreground">
              Signed in as{" "}
              <strong className="text-foreground">{session.user.email}</strong>.
              Enter your university roll number once to unlock Campus Hub.
            </p>
          </div>

          {error && (
            <div className="rounded-2xl bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="university" className="text-xs font-medium">
                University
              </label>
              <input
                id="university"
                required
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="e.g. MAKAUT, AKTU, VTU"
                className="h-10 w-full rounded-xl bg-background px-3 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="college" className="text-xs font-medium">
                College Name
              </label>
              <input
                id="college"
                required
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder="Your college name"
                className="h-10 w-full rounded-xl bg-background px-3 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="programType" className="text-xs font-medium">
                Program Type
              </label>
              <select
                id="programType"
                value={programType}
                onChange={(e) => setProgramType(e.target.value as HitProgramType)}
                className="h-10 w-full rounded-xl bg-background px-3 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
              >
                <option value="B.Tech (MAKAUT)">B.Tech</option>
                <option value="M.Tech">M.Tech</option>
                <option value="MCA / BCA">MCA / BCA</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="branch" className="text-xs font-medium">
                Department
              </label>
              <select
                id="branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="h-10 w-full rounded-xl bg-background px-3 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
              >
                {HIT_BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rollNumber" className="text-xs font-medium">
              University Roll Number
            </label>
            <input
              id="rollNumber"
              required
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              placeholder="Enter your university roll number"
              inputMode="numeric"
              maxLength={16}
              className="h-10 w-full rounded-xl bg-background px-3.5 font-mono text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
            <p className="text-[11px] text-faint">
              Official numeric university roll number. Unique per university.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-hive w-full py-2.5 text-sm cursor-pointer disabled:opacity-60"
          >
            {submitting ? "Verifying..." : "Check in & open Campus Hub"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <div className="inline-flex flex-wrap items-center gap-2 rounded-full bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>
            Verified · {profile.university ?? "University"} ·{" "}
            {profile.college ?? "College"} · {profile.rollNumber} ·{" "}
            {profile.branch} ({profile.programType})
          </span>
        </div>
      </div>
      {children}
    </>
  );
}
