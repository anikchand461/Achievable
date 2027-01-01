"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquarePlus, Star, Trash2 } from "lucide-react";
import { useSession } from "./AuthProvider";
import type { ResourceReview } from "@/lib/reviews-store";

export function ResourceReviews({
  slug,
  compact = false,
}: {
  slug: string;
  compact?: boolean;
}) {
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated";
  const isAdmin = Boolean(session?.user?.isOwner);

  const [reviews, setReviews] = useState<ResourceReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/reviews?slug=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { reviews: [] }))
      .then((d) => {
        if (!active) return;
        setReviews(Array.isArray(d.reviews) ? d.reviews : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = comment.trim();
    if (!trimmed || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ slug, rating, comment: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? data?.detail ?? "Failed to post review.");
        return;
      }
      if (data?.review) {
        setReviews((prev) => [data.review, ...prev]);
        setComment("");
        setRating(5);
      }
    } catch {
      setError("Network error while posting review.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/reviews?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      className={
        compact
          ? "space-y-4 border-t border-line pt-4"
          : "rounded-3xl bg-surface p-6 sm:p-9 shadow-[var(--shadow-card)] space-y-6"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MessageSquarePlus className="h-5 w-5 text-brand-text" />
          <h2 className="text-lg font-semibold">
            Student Reviews ({reviews.length})
          </h2>
        </div>
        {reviews.length > 0 && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-honey-soft px-3 py-1 text-xs font-semibold text-honey-text">
            <Star className="h-3.5 w-3.5 fill-current" />
            <span>
              {(
                reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
              ).toFixed(1)}
              /5 avg
            </span>
          </div>
        )}
      </div>

      {reviews.length > 0 && (() => {
        const total = reviews.length;
        const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / total;
        return (
          <div className="grid gap-4 sm:grid-cols-[auto_1fr] items-center rounded-2xl border border-line bg-surface-2 p-4 sm:p-5">
            <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-1.5 sm:pr-5 sm:border-r sm:border-line">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-bold tracking-tight text-foreground">
                  {avg.toFixed(1)}
                </span>
                <span className="text-sm font-medium text-muted-foreground">/ 5</span>
              </div>
              <div className="flex items-center gap-0.5 text-amber-400">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-3.5 w-3.5 ${
                      s <= Math.round(avg)
                        ? "fill-amber-400 text-amber-400"
                        : "text-muted-foreground/30"
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-muted-foreground">
                {total} {total === 1 ? "review" : "reviews"}
              </span>
            </div>

            <div className="space-y-1.5 min-w-0">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = reviews.filter((r) => r.rating === star).length;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={star} className="flex items-center gap-2.5 text-xs">
                    <span className="w-7 shrink-0 font-medium text-foreground tabular-nums">
                      {star} ★
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-background/80 shadow-[inset_0_0_0_1px_var(--line)]">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 shrink-0 text-right text-muted-foreground tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {isAuthenticated ? (
        <form
          onSubmit={submitReview}
          className="rounded-2xl bg-surface-2 p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Your rating
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} out of 5`}
                  className="p-1 cursor-pointer transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-4 w-4 ${
                      star <= rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-muted-foreground/40"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Share how this resource helped you, what's great, or who it's best for..."
            className="w-full rounded-xl bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40"
          />

          {error && <p className="text-xs text-rose-500">{error}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !comment.trim()}
              className="rounded-full bg-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Posting..." : "Post review"}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl bg-surface-2 p-4 text-sm text-muted-foreground flex flex-wrap items-center justify-between gap-3">
          <span>Sign in to share your review with other students.</span>
          <Link
            href="/login"
            className="rounded-full bg-indigo-500 px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            Sign in
          </Link>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <div className="h-20 animate-pulse rounded-2xl bg-surface-2" />
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No student reviews yet. Be the first to review this resource.
        </p>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-2xl bg-surface-2 p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {rev.userName}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-3 w-3 ${
                            idx < rev.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-muted-foreground/30"
                          }`}
                        />
                      ))}
                    </span>
                    <span className="text-[11px] text-faint">
                      {rev.createdAt.slice(0, 10)}
                    </span>
                  </div>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleDelete(rev.id)}
                    disabled={deletingId === rev.id}
                    aria-label="Delete review"
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-background px-2.5 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                )}
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
