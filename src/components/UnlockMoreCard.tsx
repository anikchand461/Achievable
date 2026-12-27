"use client";

import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import { signIn } from "@/components/AuthProvider";

interface UnlockMoreCardProps {
  title: string;
  description: string;
  nextPath?: string;
  compact?: boolean;
}

export function UnlockMoreCard({
  title,
  description,
  nextPath = "/campus",
  compact = false,
}: UnlockMoreCardProps) {
  const loginHref = `/login?next=${encodeURIComponent(nextPath)}`;

  return (
    <div
      className={`relative flex flex-col justify-between rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/10 via-surface to-violet-500/10 ${
        compact ? "p-4" : "p-5 sm:p-6"
      }`}
    >
      <div className="space-y-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-brand-text">
          <Lock className="h-3 w-3" />
          <span>Sign in to unlock</span>
        </span>
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => signIn("google", { callbackUrl: nextPath })}
          className="btn-hive w-full sm:w-auto px-4 py-2 text-xs cursor-pointer"
        >
          <span>Continue with Google</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
        <Link
          href={loginHref}
          className="text-xs font-medium text-brand-text hover:underline"
        >
          Why sign in?
        </Link>
      </div>
    </div>
  );
}
