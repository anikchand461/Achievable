"use client";

import { ChangeEvent, FormEvent, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Camera, CheckCircle2, LogOut, Moon, Shield, ShieldCheck, Sun } from "lucide-react";
import { signOut, useSession } from "@/components/AuthProvider";
import { CollegeAutocomplete } from "@/components/CollegeAutocomplete";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { useTheme } from "@/components/ThemeProvider";

export default function ProfilePage() {
  const { data: session, status, refresh } = useSession();
  const { theme, toggleTheme } = useTheme();
  const user = session?.user;

  const [collegeDraft, setCollegeDraft] = useState<string | null>(null);
  const [rollDraft, setRollDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState(false);

  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [avatarOverride, setAvatarOverride] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const college = collegeDraft ?? (user?.college?.trim() ?? "");
  const rollNumber = rollDraft ?? (user?.rollNumber?.trim() ?? "");

  const avatarSrc = avatarOverride ?? user?.image ?? null;
  const initials = (user?.name ?? user?.email ?? "A").slice(0, 1).toUpperCase();
  const isVerifiedTick = Boolean(user?.college?.trim() && user?.rollNumber?.trim());

  const handleAvatarFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAvatarSaving(true);
    setSaveErr(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read image"));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error("Invalid image"));
          img.onload = () => {
            const maxDim = 256;
            const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
            const w = Math.max(1, Math.round(img.width * ratio));
            const h = Math.max(1, Math.round(img.height * ratio));
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            if (!ctx) return reject(new Error("Canvas unavailable"));
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL("image/jpeg", 0.84));
          };
          img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/users/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setSaveErr(d?.detail ?? d?.error ?? "Could not update profile photo.");
        return;
      }
      setAvatarOverride(dataUrl);
      setAvatarBroken(false);
      await refresh();
    } catch {
      setSaveErr("Could not upload profile photo.");
    } finally {
      setAvatarSaving(false);
    }
  };

  const handleSaveVerification = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedCollege = college.trim();
    const trimmedRoll = rollNumber.trim();
    if (!trimmedCollege) {
      setSaveErr("Please enter your college name.");
      return;
    }
    if (!trimmedRoll) {
      setSaveErr("Please enter your university roll number.");
      return;
    }
    setSaving(true);
    setSaveErr(null);
    setSaveOk(false);
    try {
      const res = await fetch("/api/users/roll-number", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          college: trimmedCollege,
          rollNumber: trimmedRoll,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveErr(data?.detail ?? data?.error ?? "Could not save verification details.");
        return;
      }
      await refresh();
      setSaveOk(true);
    } catch {
      setSaveErr("Network error while saving verification details.");
    } finally {
      setSaving(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 text-center text-sm text-muted-foreground">
        Loading profile…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 text-center text-sm text-muted-foreground">
        Please sign in to view your profile.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Profile &amp; Verification
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your profile photo, college, university roll number, and session.
        </p>
      </div>

      {/* Profile Header Card */}
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-2xl font-bold text-brand-text ring-2 ring-brand/30">
              {avatarSrc && !avatarBroken ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarSrc}
                  alt={user.name ?? "Profile"}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarBroken(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={avatarSaving}
              title="Change profile photo"
              aria-label="Change profile photo"
              className="absolute -bottom-1 -right-1 inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-brand text-white shadow hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarFile}
              className="hidden"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground truncate">
                {user.name ?? "Student"}
              </h2>
              {isVerifiedTick && <VerifiedBadge size="md" />}
            </div>
            <p className="text-sm text-muted-foreground truncate">{user.email}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {user.isOwner ? (
                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-text">
                  OWNER
                </span>
              ) : isVerifiedTick ? (
                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-text">
                  VERIFIED STUDENT
                </span>
              ) : (
                <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  MEMBER
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Inline Verification Form */}
      <form
        onSubmit={handleSaveVerification}
        className="rounded-3xl border border-line bg-surface p-6 shadow-[var(--shadow-card)] space-y-4"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-brand-text" />
          <h3 className="text-base font-semibold text-foreground">
            Student Verification
          </h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Start typing your college name to pick from suggestions, or enter your own college name directly.
        </p>

        <div className="space-y-1.5">
          <label htmlFor="profile-college" className="text-xs font-medium text-foreground">
            College Name
          </label>
          <CollegeAutocomplete
            id="profile-college"
            value={college}
            onChange={(val) => {
              setCollegeDraft(val);
              setSaveOk(false);
            }}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-roll" className="text-xs font-medium text-foreground">
            University Roll Number
          </label>
          <input
            id="profile-roll"
            type="text"
            value={rollNumber}
            onChange={(e) => {
              setRollDraft(e.target.value);
              setSaveOk(false);
            }}
            placeholder="e.g. 10300124029"
            maxLength={40}
            required
            className="w-full rounded-xl border border-line bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-faint focus:border-brand focus:outline-none"
          />
        </div>

        {saveErr && (
          <p className="text-xs text-rose-500">{saveErr}</p>
        )}
        {saveOk && (
          <p className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            <span>Verification details saved!</span>
          </p>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={saving || !college.trim() || !rollNumber.trim()}
            className="btn-hive px-5 py-2.5 text-sm disabled:opacity-50 cursor-pointer"
          >
            {saving ? "Saving..." : "Save & Get Verified Tick"}
          </button>
        </div>
      </form>

      {/* Appearance & Admin */}
      <div className="rounded-3xl border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {theme === "dark" ? (
              <Moon className="h-4 w-4 text-brand-text" />
            ) : (
              <Sun className="h-4 w-4 text-brand-text" />
            )}
            <div>
              <div className="text-sm font-semibold text-foreground">Appearance</div>
              <div className="text-xs text-muted-foreground">
                {theme === "dark" ? "Dark mode" : "Light mode"}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 px-4 py-2 text-xs font-semibold text-foreground hover:bg-background transition-colors cursor-pointer"
          >
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>Switch to {theme === "dark" ? "Light" : "Dark"}</span>
          </button>
        </div>

        {user.isOwner && (
          <Link
            href="/admin"
            className="flex items-center justify-between gap-4 border-t border-line pt-4 group"
          >
            <div className="flex items-center gap-3">
              <Shield className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
              <div>
                <div className="text-sm font-semibold text-foreground group-hover:text-brand-text transition-colors">
                  Admin Console
                </div>
                <div className="text-xs text-muted-foreground">
                  Moderate submissions, PYQs &amp; manage users
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>

      {/* Session / Sign Out */}
      <div className="rounded-3xl border border-line bg-surface p-5 shadow-[var(--shadow-card)] flex items-center justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-foreground">Session</div>
          <div className="text-xs text-muted-foreground">
            Signed in as {user.email}
          </div>
        </div>
        <button
          type="button"
          onClick={() => signOut()}
          className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}
