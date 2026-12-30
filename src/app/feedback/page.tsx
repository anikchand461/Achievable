"use client";

import { FormEvent, useState } from "react";
import { CheckCircle2, MessageSquare, Send } from "lucide-react";

export default function FeedbackPage() {
  const [platform, setPlatform] = useState("Web");
  const [category, setCategory] = useState("General feedback");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError("");
    setDone(false);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, platform, message }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.detail ?? data.error ?? "Could not send feedback.");
      } else {
        setMessage("");
        setDone(true);
      }
    } catch {
      setError("Network error while sending feedback.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-surface-2 px-3 py-1 text-xs font-medium text-brand-text shadow-[inset_0_0_0_1px_var(--line)]">
          <MessageSquare className="h-3.5 w-3.5" />
          <span>Feedback</span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Send feedback
        </h1>
        <p className="text-sm text-muted-foreground">
          Spot a bug, broken link, or have a feature idea for Mobile or Web? Send it directly to the CampusHive team.
        </p>
      </div>

      <section className="rounded-3xl bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)]">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="fb-page-platform" className="text-sm font-medium">
                Platform
              </label>
              <select
                id="fb-page-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="h-10 w-full rounded-xl bg-background px-3 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
              >
                <option value="Web">Web</option>
                <option value="Mobile">Mobile</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fb-page-category" className="text-sm font-medium">
                Category
              </label>
              <select
                id="fb-page-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 w-full rounded-xl bg-background px-3 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
              >
                <option value="General feedback">General feedback</option>
                <option value="Bug report">Bug report</option>
                <option value="Feature request">Feature request</option>
                <option value="Resource suggestion">Resource suggestion</option>
                <option value="Campus Hub">Campus Hub</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fb-page-message" className="text-sm font-medium">
              Message
            </label>
            <textarea
              id="fb-page-message"
              rows={4}
              required
              minLength={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your feedback (min 5 chars)..."
              className="w-full rounded-xl bg-background p-3.5 text-sm shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </div>

          {error && <p className="text-sm text-rose-500">{error}</p>}
          {done && (
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Feedback sent. Thank you!
            </p>
          )}

          <div>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {sending ? "Sending..." : "Send feedback"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
