"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Send } from "lucide-react";
import { SHELVES } from "@/data/shelves";
import type { StoredSubmission } from "@/lib/submissions-store";

export default function SubmitPage() {
  const [submissions, setSubmissions] = useState<StoredSubmission[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [shelf, setShelf] = useState(SHELVES[0].slug);
  const [type, setType] = useState("Course");
  const [pricing, setPricing] = useState("Free");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [fbCategory, setFbCategory] = useState("General feedback");
  const [fbPlatform, setFbPlatform] = useState("Web");
  const [fbMessage, setFbMessage] = useState("");
  const [fbSending, setFbSending] = useState(false);
  const [fbError, setFbError] = useState("");
  const [fbDone, setFbDone] = useState(false);

  useEffect(() => {
    fetch("/api/submissions")
      .then((r) => r.json())
      .then((d) => setSubmissions(d.submissions ?? []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    setSubmitting(true);
    setError("");
    setSubmitted(false);

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          url: url.trim(),
          shelf,
          type,
          pricing,
          note: note.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail ?? data.error ?? "Failed to submit");
      } else {
        setSubmissions((prev) => [data.submission, ...prev]);
        setTitle("");
        setUrl("");
        setNote("");
        setSubmitted(true);
      }
    } catch {
      setError("Network error while saving submission.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFeedback = async (e: FormEvent) => {
    e.preventDefault();
    setFbSending(true);
    setFbError("");
    setFbDone(false);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: fbCategory,
          platform: fbPlatform,
          message: fbMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFbError(data.detail ?? data.error ?? "Could not send feedback.");
      } else {
        setFbMessage("");
        setFbDone(true);
      }
    } catch {
      setFbError("Network error while sending feedback.");
    } finally {
      setFbSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Submit a resource
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground">
            Found something genuinely useful? Send it in. Free, freemium, and
            worth-it paid resources are all welcome — once approved, your name
            will be displayed on the resource for contributor credit.
          </p>
        </div>

        <Link
          href="/admin"
          className="text-xs font-medium text-brand-text hover:underline"
        >
          Open review queue →
        </Link>
      </div>

      <div className="grid gap-8 md:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="md:col-span-2 rounded-3xl bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-5"
        >
          {submitted && (
            <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-500/10 p-3.5 text-sm text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Saved to the review queue! Check{" "}
                <Link href="/admin" className="underline font-medium">
                  /admin
                </Link>{" "}
                to approve or manage submissions.
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-2xl bg-rose-500/10 p-3.5 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="title" className="text-sm font-medium">
              Title
            </label>
            <input
              id="title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Designing Data-Intensive Applications"
              className="h-10 w-full rounded-xl bg-background px-3.5 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="url" className="text-sm font-medium">
              URL
            </label>
            <input
              id="url"
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="h-10 w-full rounded-xl bg-background px-3.5 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="shelf" className="text-sm font-medium">
                Shelf
              </label>
              <select
                id="shelf"
                value={shelf}
                onChange={(e) => setShelf(e.target.value)}
                className="h-10 w-full rounded-xl bg-background px-3 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
              >
                {SHELVES.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="type" className="text-sm font-medium">
                Format
              </label>
              <select
                id="type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="h-10 w-full rounded-xl bg-background px-3 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
              >
                <option value="Course">Course</option>
                <option value="Tool">Tool</option>
                <option value="Article">Article</option>
                <option value="Book">Book</option>
                <option value="Sheet">Sheet</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pricing" className="text-sm font-medium">
                Pricing
              </label>
              <select
                id="pricing"
                value={pricing}
                onChange={(e) => setPricing(e.target.value)}
                className="h-10 w-full rounded-xl bg-background px-3 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
              >
                <option value="Free">Free</option>
                <option value="Freemium">Freemium</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="note" className="text-sm font-medium">
              Why is it worth someone&apos;s time?
            </label>
            <textarea
              id="note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What did you learn or build with it?"
              className="w-full rounded-xl bg-background p-3.5 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-hive px-6 py-2.5 text-sm cursor-pointer disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? "Submitting..." : "Submit pick"}</span>
          </button>
        </form>

        <aside className="rounded-3xl bg-surface p-6 shadow-[var(--shadow-card)] space-y-4 h-fit">
          <h2 className="text-base font-semibold">What gets in</h2>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>Teaches something real, not a link farm or SEO wrapper.</span>
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>Free, freemium with a useful free tier, or clearly worth the price.</span>
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>Still maintained, accurate, and working when opened.</span>
            </li>
          </ul>
        </aside>
      </div>

      {submissions.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Recent submissions</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {submissions.slice(0, 6).map((sub) => (
              <div
                key={sub.id}
                className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)] space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs text-faint">
                  <span>
                    {sub.type} · {sub.pricing} · {sub.status}
                  </span>
                  <span>{sub.createdAt}</span>
                </div>
                <a
                  href={sub.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block font-semibold text-foreground hover:text-brand-text"
                >
                  {sub.title}
                </a>
                {sub.note && (
                  <p className="text-xs text-muted-foreground">{sub.note}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section
        id="feedback"
        className="rounded-3xl bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-5"
      >
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight">Send feedback</h2>
          <p className="text-sm text-muted-foreground">
            Spot a bug, broken link, or have a feature idea? Send it directly to the CampusHive team.
          </p>
        </div>

        <form onSubmit={handleFeedback} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="fb-platform" className="text-sm font-medium">
                Platform
              </label>
              <select
                id="fb-platform"
                value={fbPlatform}
                onChange={(e) => setFbPlatform(e.target.value)}
                className="h-10 w-full rounded-xl bg-background px-3 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
              >
                <option value="Web">Web</option>
                <option value="Mobile">Mobile</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="fb-category" className="text-sm font-medium">
                Category
              </label>
              <select
                id="fb-category"
                value={fbCategory}
                onChange={(e) => setFbCategory(e.target.value)}
                className="h-10 w-full rounded-xl bg-background px-3 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
              >
                <option value="General feedback">General feedback</option>
                <option value="Bug report">Bug report</option>
                <option value="Feature request">Feature request</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fb-message" className="text-sm font-medium">
              Message
            </label>
            <textarea
              id="fb-message"
              rows={3}
              required
              minLength={5}
              value={fbMessage}
              onChange={(e) => setFbMessage(e.target.value)}
              placeholder="Share your feedback..."
              className="w-full rounded-xl bg-background p-3.5 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </div>

          {fbError && <p className="text-sm text-rose-500">{fbError}</p>}
          {fbDone && (
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Feedback sent. Thank you!
            </p>
          )}

          <div>
            <button
              type="submit"
              disabled={fbSending}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 px-5 py-2.5 text-sm font-medium text-foreground hover:bg-background disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {fbSending ? "Sending..." : "Send feedback"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
