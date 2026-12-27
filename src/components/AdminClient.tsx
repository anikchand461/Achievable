"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Clock, ExternalLink, Search, Trash2, Users, X } from "lucide-react";
import type { StoredSubmission, SubmissionStatus } from "@/lib/submissions-store";
import type { TrackedUser, VerificationStatus } from "@/lib/users-store";
import { getShelfBySlug } from "@/data/shelves";

function formatDuration(totalSeconds?: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds ?? 0));
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

function formatLocalDateTime(value?: string): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return value.slice(0, 16).replace("T", " ");
  }
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function AdminClient() {
  const [submissions, setSubmissions] = useState<StoredSubmission[]>([]);
  const [users, setUsers] = useState<TrackedUser[]>([]);
  const [userQuery, setUserQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [subRes, usrRes] = await Promise.all([
        fetch("/api/submissions"),
        fetch("/api/users"),
      ]);
      const subData = await subRes.json();
      const usrData = await usrRes.json();
      setSubmissions(subData.submissions ?? []);
      setUsers(usrData.users ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id: string, status: SubmissionStatus) => {
    const res = await fetch("/api/submissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setSubmissions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status } : s))
      );
    }
  };

  const deleteSubmission = async (id: string, title: string) => {
    if (!window.confirm(`Delete submission "${title}"?`)) {
      return;
    }
    const res = await fetch(`/api/submissions?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSubmissions((prev) => prev.filter((s) => s.id !== id));
    }
  };

  const setUserStatus = async (id: string, verificationStatus: VerificationStatus) => {
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, verificationStatus }),
    });
    if (res.ok) {
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, verificationStatus } : u))
      );
    }
  };

  const deleteUser = async (id: string, email: string) => {
    if (!window.confirm(`Delete user ${email}? This removes their login and profile.`)) {
      return;
    }
    const res = await fetch(`/api/users?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== id));
    }
  };

  const verifiedCount = users.filter((u) => u.verificationStatus === "verified").length;
  const blockedCount = users.filter((u) => u.verificationStatus === "blocked").length;
  const pendingSubmissions = submissions.filter((s) => s.status === "pending").length;
  const q = userQuery.trim().toLowerCase();
  const filteredUsers = q
    ? users.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.college ?? "").toLowerCase().includes(q) ||
          (u.university ?? "").toLowerCase().includes(q) ||
          (u.branch ?? "").toLowerCase().includes(q)
      )
    : users;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>{" "}
            / Owner Admin
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Owner control center
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage community resource submissions and registered student accounts.
          </p>
        </div>

        <Link
          href="/submit"
          className="rounded-full bg-surface px-4 py-2 text-xs font-medium shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
        >
          + New submission
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
          <div className="text-xs text-muted-foreground">Total Logins</div>
          <div className="mt-1 font-mono text-2xl font-semibold">{users.length}</div>
        </div>
        <div className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
          <div className="text-xs text-muted-foreground">Verified Students</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
            {verifiedCount}
          </div>
        </div>
        <div className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
          <div className="text-xs text-muted-foreground">Blocked Accounts</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-rose-600 dark:text-rose-400">
            {blockedCount}
          </div>
        </div>
        <div className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
          <div className="text-xs text-muted-foreground">Pending Reviews</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-amber-600 dark:text-amber-300">
            {pendingSubmissions}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-surface" />
          <div className="h-24 animate-pulse rounded-2xl bg-surface" />
        </div>
      ) : submissions.length === 0 ? (
        <div className="rounded-2xl bg-surface p-10 text-center shadow-[var(--shadow-card)] space-y-2">
          <Clock className="mx-auto h-6 w-6 text-faint" />
          <p className="font-medium">No submissions in the queue yet</p>
          <p className="text-sm text-muted-foreground">
            Submit a resource on{" "}
            <Link href="/submit" className="text-brand-text hover:underline">
              /submit
            </Link>{" "}
            and it will appear here for review.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {submissions.map((sub) => {
            const shelf = getShelfBySlug(sub.shelf);
            return (
              <div
                key={sub.id}
                className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-medium capitalize ${
                        sub.status === "approved"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : sub.status === "rejected"
                          ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                          : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {sub.status}
                    </span>
                    <span className="text-muted-foreground">
                      {shelf?.name ?? sub.shelf} · {sub.type} · {sub.pricing}
                    </span>
                    <span className="text-faint">{sub.createdAt}</span>
                  </div>

                  <a
                    href={sub.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-base font-semibold text-foreground hover:text-brand-text"
                  >
                    {sub.title}
                    <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                  </a>

                  {sub.note && (
                    <p className="text-sm text-muted-foreground">{sub.note}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setStatus(sub.id, "approved")}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus(sub.id, "rejected")}
                    className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSubmission(sub.id, sub.title)}
                    aria-label={`Delete ${sub.title}`}
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-background px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tracked Google Users */}
      <section className="space-y-4 pt-4 border-t border-line">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-brand-text" />
            <h2 className="text-xl font-semibold">
              Signed-in Users ({filteredUsers.length})
            </h2>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <input
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder="Filter by name, email, or college..."
              className="h-9 w-full rounded-full bg-surface pl-8 pr-3 text-xs shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="rounded-2xl bg-surface p-6 text-sm text-muted-foreground shadow-[var(--shadow-card)]">
            {users.length === 0 ? (
              <>
                No Google logins recorded yet. Once students sign in at{" "}
                <Link href="/login" className="text-brand-text hover:underline">
                  /login
                </Link>
                , their name, email, login count, and last login time appear here.
              </>
            ) : (
              <>No users match &ldquo;{userQuery}&rdquo;.</>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl bg-surface shadow-[var(--shadow-card)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs text-faint">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">College &amp; Dept</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Logins</th>
                  <th className="px-4 py-3 font-medium">Time Spent</th>
                  <th className="px-4 py-3 font-medium">Last Active</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium text-foreground">
                      {u.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {u.email}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {u.branch || u.college ? (
                        <div>
                          <span className="font-medium text-foreground">
                            {u.branch ?? "Branch"}
                          </span>
                          <span className="text-muted-foreground">
                            {" "}
                            · {u.university ?? "MAKAUT"} ·{" "}
                            {u.college ?? "HIT Haldia"}
                          </span>
                        </div>
                      ) : (
                        <span className="text-faint">Not checked in</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-medium capitalize ${
                          u.verificationStatus === "verified"
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : u.verificationStatus === "blocked"
                            ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                            : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                        }`}
                      >
                        {u.verificationStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {u.loginCount}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-foreground">
                      {formatDuration(u.activeSeconds)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {formatLocalDateTime(u.lastActiveAt ?? u.lastLoginAt)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="flex items-center gap-1.5">
                        {u.verificationStatus !== "verified" && (
                          <button
                            type="button"
                            onClick={() => setUserStatus(u.id, "verified")}
                            className="rounded-full bg-emerald-600 px-2.5 py-1 font-medium text-white hover:opacity-90 cursor-pointer"
                          >
                            Verify
                          </button>
                        )}
                        {u.verificationStatus !== "blocked" && (
                          <button
                            type="button"
                            onClick={() => setUserStatus(u.id, "blocked")}
                            className="rounded-full bg-surface-2 px-2.5 py-1 font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            Block
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteUser(u.id, u.email)}
                          className="rounded-full bg-rose-600/15 px-2.5 py-1 font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-600/25 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
