"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Clock, ExternalLink, FileText, RotateCcw, Search, ShieldCheck, Trash2, Users, X } from "lucide-react";
import type { StoredSubmission, SubmissionStatus } from "@/lib/submissions-store";
import type { TrackedUser, VerificationStatus } from "@/lib/users-store";
import { VerifiedBadge } from "./VerifiedBadge";
import { getShelfBySlug } from "@/data/shelves";
import { useHiddenItems } from "./HiddenItemsProvider";
import { ConfirmDialog } from "./ConfirmDialog";

type PyqReviewStatus = "pending" | "approved" | "rejected";

interface AdminPyqPaper {
  id: string;
  code: string;
  subject: string;
  branch: string;
  semester: number;
  years: string;
  url: string;
  status: PyqReviewStatus;
  submittedBy?: string | null;
  updatedAt: string;
}

interface DailyActivePoint {
  day: string;
  label: string;
  count: number;
  usageSeconds?: number;
}

interface DailyBreakdownItem {
  label: string;
  count: number;
}

interface TopActiveUser {
  name: string;
  email: string;
  branch: string;
  loginCount: number;
  activeSeconds: number;
}

interface DailyActiveStats {
  days: DailyActivePoint[];
  todayCount: number;
  todayUsageSeconds?: number;
  totalUsers?: number;
  activeNow: number;
  peakCount: number;
  wau?: number;
  mau?: number;
  newToday?: number;
  newWeek?: number;
  totalActiveSeconds?: number;
  avgActiveSeconds?: number;
  savedUsersCount?: number;
  branches?: DailyBreakdownItem[];
  colleges?: DailyBreakdownItem[];
  topUsers?: TopActiveUser[];
  updatedAt: string;
}

const PROTECTED_ADMIN_EMAILS = new Set([
  "sujitkrishna2006@gmail.com",
  "anikchand461@gmail.com",
]);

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
  const { hiddenResourceSlugs, hiddenPyqIds, restoreItem } = useHiddenItems();
  const [submissions, setSubmissions] = useState<StoredSubmission[]>([]);
  const [pyqs, setPyqs] = useState<AdminPyqPaper[]>([]);
  const [pyqFilter, setPyqFilter] = useState<"pending" | "all">("pending");
  const [adminTab, setAdminTab] = useState<"analytics" | "users" | "reviews">("analytics");
  const [catchupFilter, setCatchupFilter] = useState<"not_approved" | "approved">("not_approved");
  const [users, setUsers] = useState<TrackedUser[]>([]);
  const [dailyStats, setDailyStats] = useState<DailyActiveStats | null>(null);
  const [refreshingDaily, setRefreshingDaily] = useState(false);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(Date.now() + 5.5 * 3600 * 1000);
    d.setUTCDate(d.getUTCDate() - 13);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() =>
    new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10)
  );
  const dailyAbortRef = useRef<AbortController | null>(null);
  const [userQuery, setUserQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<{
    kind: "submission" | "user" | "pyq";
    id: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchDailyRange = async (from: string, to: string) => {
    dailyAbortRef.current?.abort();
    const controller = new AbortController();
    dailyAbortRef.current = controller;
    setRefreshingDaily(true);
    try {
      const params = new URLSearchParams();
      if (from) params.set("start", from);
      if (to) params.set("end", to);
      const res = await fetch(`/api/admin/daily-active?${params.toString()}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!res.ok) return;
      const d = await res.json();
      if (!controller.signal.aborted && d && Array.isArray(d.days)) {
        setDailyStats(d);
      }
    } catch {
      // ignore aborted or transient network errors
    } finally {
      if (dailyAbortRef.current === controller) {
        setRefreshingDaily(false);
      }
    }
  };

  const load = async () => {
    try {
      const params = new URLSearchParams();
      if (startDate) params.set("start", startDate);
      if (endDate) params.set("end", endDate);
      const [subRes, usrRes, pyqRes, dauRes] = await Promise.all([
        fetch("/api/submissions"),
        fetch("/api/users"),
        fetch("/api/pyqs?all=1"),
        fetch(`/api/admin/daily-active?${params.toString()}`, { cache: "no-store" }),
      ]);
      const subData = await subRes.json();
      const usrData = await usrRes.json();
      const pyqData = await pyqRes.json().catch(() => ({}));
      const dauData = dauRes.ok ? await dauRes.json().catch(() => null) : null;
      setSubmissions(subData.submissions ?? []);
      setUsers(usrData.users ?? []);
      setPyqs(pyqData.papers ?? []);
      if (dauData && Array.isArray(dauData.days)) {
        setDailyStats(dauData);
      }
    } finally {
      setLoading(false);
    }
  };

  const refreshDailyStats = async () => {
    setRefreshingDaily(true);
    try {
      await fetchDailyRange(startDate, endDate);
    } finally {
      setRefreshingDaily(false);
    }
  };

  const applyRangePreset = (days: number) => {
    const to = new Date(Date.now() + 5.5 * 3600 * 1000);
    const from = new Date(to.getTime());
    from.setUTCDate(from.getUTCDate() - (days - 1));
    const fromStr = from.toISOString().slice(0, 10);
    const toStr = to.toISOString().slice(0, 10);
    setStartDate(fromStr);
    setEndDate(toStr);
    void fetchDailyRange(fromStr, toStr);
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

  const deleteSubmission = (id: string, title: string) => {
    setPendingDelete({ kind: "submission", id, label: title });
  };

  const setUserStatus = async (id: string, verificationStatus: VerificationStatus) => {
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, verificationStatus }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === id
            ? data.user ?? { ...u, verificationStatus }
            : u
        )
      );
    }
  };

  const deleteUser = (id: string, email: string) => {
    setPendingDelete({ kind: "user", id, label: email });
  };

  const setPyqStatus = async (id: string, status: PyqReviewStatus) => {
    const res = await fetch("/api/pyqs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setPyqs((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status } : p))
      );
    }
  };

  const deletePyq = (id: string, subject: string) => {
    setPendingDelete({ kind: "pyq", id, label: subject });
  };

  const confirmPendingDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      if (pendingDelete.kind === "submission") {
        const res = await fetch(
          `/api/submissions?id=${encodeURIComponent(pendingDelete.id)}`,
          { method: "DELETE" }
        );
        if (res.ok) {
          setSubmissions((prev) => prev.filter((s) => s.id !== pendingDelete.id));
        }
      } else if (pendingDelete.kind === "user") {
        const res = await fetch(
          `/api/users?id=${encodeURIComponent(pendingDelete.id)}`,
          { method: "DELETE" }
        );
        if (res.ok) {
          setUsers((prev) => prev.filter((u) => u.id !== pendingDelete.id));
        }
      } else if (pendingDelete.kind === "pyq") {
        const res = await fetch(
          `/api/pyqs?id=${encodeURIComponent(pendingDelete.id)}`,
          { method: "DELETE" }
        );
        if (res.ok) {
          setPyqs((prev) => prev.filter((p) => p.id !== pendingDelete.id));
        }
      }
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const verifiedCount = users.filter((u) => u.verificationStatus === "verified").length;
  const blockedCount = users.filter((u) => u.verificationStatus === "blocked").length;
  const activeSubmissions = submissions.filter((s) => s.status !== "approved");
  const approvedSubmissions = submissions.filter((s) => s.status === "approved");
  const pendingSubmissions = submissions.filter((s) => s.status === "pending").length;
  const pendingPyqs = pyqs.filter((p) => p.status === "pending").length;
  const approvedPyqs = pyqs.filter((p) => p.status === "approved");
  const visibleSubmissions =
    catchupFilter === "approved" ? approvedSubmissions : activeSubmissions;
  const visiblePyqs =
    pyqFilter === "pending"
      ? pyqs.filter((p) => p.status === "pending" || p.status === "rejected")
      : pyqs;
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
            {pendingSubmissions + pendingPyqs}
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            {pendingSubmissions} resources · {pendingPyqs} PYQs
          </div>
        </div>
      </div>

      {/* 3 Admin Sub-Pages: Analytics / Users / Catchups & Reviews */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-3">
        {(
          [
            { id: "analytics", label: "Graph & Analytics" },
            { id: "users", label: `Users (${users.length})` },
            {
              id: "reviews",
              label: `Catchups & Reviews (${pendingSubmissions + pendingPyqs})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setAdminTab(tab.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              adminTab === tab.id
                ? "bg-indigo-500 text-white shadow-sm"
                : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Page 1: Live Daily Users & Analytics */}
      {adminTab === "analytics" && dailyStats && dailyStats.days.length > 0 && (
        <section className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold">Daily Users</h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-500">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Live · {dailyStats.activeNow} online
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Total users per day ({dailyStats.days.length} days, IST)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1 rounded-full bg-surface-2 p-1 shadow-[inset_0_0_0_1px_var(--line)]">
                {[7, 14, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => applyRangePreset(d)}
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                      dailyStats.days.length === d
                        ? "bg-indigo-500 text-white"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {d}D
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={startDate}
                  max={endDate}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    setStartDate(nextStart);
                    if (nextStart && endDate) void fetchDailyRange(nextStart, endDate);
                  }}
                  aria-label="Start date"
                  className="h-7 rounded-lg bg-surface-2 px-2 text-[11px] text-foreground shadow-[inset_0_0_0_1px_var(--line)]"
                />
                <span className="text-muted-foreground">to</span>
                <input
                  type="date"
                  value={endDate}
                  min={startDate}
                  onChange={(e) => {
                    const nextEnd = e.target.value;
                    setEndDate(nextEnd);
                    if (startDate && nextEnd) void fetchDailyRange(startDate, nextEnd);
                  }}
                  aria-label="End date"
                  className="h-7 rounded-lg bg-surface-2 px-2 text-[11px] text-foreground shadow-[inset_0_0_0_1px_var(--line)]"
                />
              </div>
              <div>
                <span className="text-muted-foreground">Today: </span>
                <span className="font-mono font-semibold text-foreground">
                  {dailyStats.todayCount}
                </span>
                <span className="text-muted-foreground">
                  {" "}
                  ({formatDuration(dailyStats.todayUsageSeconds)})
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Peak: </span>
                <span className="font-mono font-semibold text-brand-text">
                  {dailyStats.peakCount}
                </span>
              </div>
              <button
                type="button"
                onClick={refreshDailyStats}
                disabled={refreshingDaily}
                className="rounded-full bg-surface-2 px-3 py-1 text-[11px] font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {refreshingDaily ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>

          <div className="flex h-44 items-end gap-1.5 pt-2 sm:gap-2">
            {dailyStats.days.map((pt, idx) => {
              const maxVal = Math.max(1, dailyStats.peakCount);
              const pct = pt.count > 0 ? Math.max(10, Math.round((pt.count / maxVal) * 100)) : 3;
              const isToday = idx === dailyStats.days.length - 1;
              const showAllLabels = dailyStats.days.length <= 16;
              return (
                <div
                  key={pt.day}
                  title={`${pt.label}: ${pt.count} user${pt.count === 1 ? "" : "s"} · ${formatDuration(pt.usageSeconds)} total usage`}
                  className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                >
                  <span className="flex h-4 items-end font-mono text-[10px] leading-none text-muted-foreground group-hover:text-foreground">
                    {pt.count > 0 ? pt.count : ""}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t-md transition-all duration-300 ${
                        isToday
                          ? "bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.45)]"
                          : pt.count > 0
                          ? "bg-indigo-500/45 group-hover:bg-indigo-500/75"
                          : "bg-surface-2"
                      }`}
                    />
                  </div>
                  <span className="h-3.5 truncate text-[9px] leading-none text-muted-foreground">
                    {showAllLabels || idx % 3 === 0 || isToday ? pt.day.slice(8, 10) : ""}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Colorful Visual Engagement Gauges */}
          <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
            {[
              {
                label: "7d / 30d",
                value: `${dailyStats.wau ?? 0} / ${dailyStats.mau ?? 0}`,
                pct: Math.max(8, Math.round(((dailyStats.wau ?? 0) / Math.max(1, dailyStats.mau ?? 1)) * 100)),
                barClass: "bg-indigo-500",
                ringClass: "border-indigo-500/25 bg-indigo-500/5",
              },
              {
                label: "New (1d / 7d)",
                value: `+${dailyStats.newToday ?? 0} / +${dailyStats.newWeek ?? 0}`,
                pct: Math.max(8, Math.round(((dailyStats.newToday ?? 0) / Math.max(1, dailyStats.newWeek ?? 1)) * 100)),
                barClass: "bg-emerald-500",
                ringClass: "border-emerald-500/25 bg-emerald-500/5",
              },
              {
                label: "Avg / Total",
                value: `${formatDuration(dailyStats.avgActiveSeconds)} / ${formatDuration(dailyStats.totalActiveSeconds)}`,
                pct: Math.max(8, Math.round(((dailyStats.avgActiveSeconds ?? 0) / Math.max(1, dailyStats.totalActiveSeconds ?? 1)) * 100)),
                barClass: "bg-cyan-500",
                ringClass: "border-cyan-500/25 bg-cyan-500/5",
              },
              {
                label: "Saved Users",
                value: `${dailyStats.savedUsersCount ?? 0} / ${dailyStats.totalUsers ?? users.length}`,
                pct: Math.max(8, Math.round(((dailyStats.savedUsersCount ?? 0) / Math.max(1, dailyStats.totalUsers ?? users.length)) * 100)),
                barClass: "bg-amber-500",
                ringClass: "border-amber-500/25 bg-amber-500/5",
              },
            ].map((card) => (
              <div key={card.label} className={`rounded-xl border p-3 space-y-2 ${card.ringClass}`}>
                <div className="text-[11px] text-muted-foreground">{card.label}</div>
                <div className="font-mono text-sm font-semibold text-foreground">{card.value}</div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-background/80">
                  <div style={{ width: `${Math.min(100, card.pct)}%` }} className={`h-full rounded-full ${card.barClass}`} />
                </div>
              </div>
            ))}
          </div>

          {/* Colorful Top Activity Bars */}
          <div className="pt-2">
            <div className="rounded-xl bg-surface-2 p-4 space-y-3">
              <div className="text-xs font-semibold text-foreground">Top Activity</div>
              {(dailyStats.topUsers ?? []).length === 0 ? (
                <div className="h-2 w-full rounded-full bg-background" />
              ) : (
                (dailyStats.topUsers ?? []).map((tu, idx) => {
                  const maxSec = Math.max(1, dailyStats.topUsers?.[0]?.activeSeconds ?? 1);
                  const pct = Math.max(8, Math.round((tu.activeSeconds / maxSec) * 100));
                  const barColors = [
                    "bg-indigo-500",
                    "bg-emerald-500",
                    "bg-cyan-500",
                    "bg-amber-500",
                    "bg-rose-500",
                  ];
                  return (
                    <div key={tu.email} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate font-medium text-foreground">{tu.name}</span>
                        <span className="shrink-0 font-mono font-semibold text-foreground">
                          {formatDuration(tu.activeSeconds)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-background">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full transition-all duration-300 ${barColors[idx % barColors.length]}`}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      )}

      {adminTab === "reviews" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-brand-text" />
              <h2 className="text-xl font-semibold">
                {catchupFilter === "approved"
                  ? `Approved Catchups (${approvedSubmissions.length})`
                  : `Catchups (${activeSubmissions.length})`}
              </h2>
            </div>

            <select
              aria-label="Filter catchups by approval status"
              value={catchupFilter}
              onChange={(e) =>
                setCatchupFilter(e.target.value as "not_approved" | "approved")
              }
              className="h-9 rounded-full bg-surface px-4 text-xs font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40 cursor-pointer"
            >
              <option value="not_approved">
                Not approved ({activeSubmissions.length})
              </option>
              <option value="approved">
                Approved ({approvedSubmissions.length})
              </option>
            </select>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-24 animate-pulse rounded-2xl bg-surface" />
              <div className="h-24 animate-pulse rounded-2xl bg-surface" />
            </div>
          ) : visibleSubmissions.length === 0 ? (
        <div className="rounded-2xl bg-surface p-10 text-center shadow-[var(--shadow-card)] space-y-2">
          <Clock className="mx-auto h-6 w-6 text-faint" />
          <p className="font-medium">
            {catchupFilter === "approved"
              ? "No approved catchups yet"
              : "No active catchups in the queue right now"}
          </p>
          <p className="text-sm text-muted-foreground">
            {catchupFilter === "approved" ? (
              "Switch the dropdown to Not approved to review pending submissions."
            ) : (
              <>
                Submit a resource on{" "}
                <Link href="/submit" className="text-brand-text hover:underline">
                  /submit
                </Link>{" "}
                and it will appear here for review.
              </>
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleSubmissions.map((sub) => {
            const shelf = getShelfBySlug(sub.shelf);
            const isApproved = sub.status === "approved";
            return (
              <div
                key={sub.id}
                className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-medium capitalize ${
                        isApproved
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
                  {!isApproved && (
                    <button
                      type="button"
                      onClick={() => setStatus(sub.id, "approved")}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                  )}
                  {!isApproved && sub.status !== "rejected" && (
                    <button
                      type="button"
                      onClick={() => setStatus(sub.id, "rejected")}
                      className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  )}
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

      {/* PYQ Add Reviews */}
      <section className="space-y-4 pt-4 border-t border-line">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-brand-text" />
            <h2 className="text-xl font-semibold">
              PYQ Add Reviews ({pendingPyqs} pending)
            </h2>
          </div>
          <div className="flex items-center gap-1 rounded-full bg-surface p-1 shadow-[inset_0_0_0_1px_var(--line)]">
            <button
              type="button"
              onClick={() => setPyqFilter("pending")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                pyqFilter === "pending"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Pending &amp; Rejected ({pyqs.filter((p) => p.status !== "approved").length})
            </button>
            <button
              type="button"
              onClick={() => setPyqFilter("all")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                pyqFilter === "all"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All ({pyqs.length})
            </button>
          </div>
        </div>

        {visiblePyqs.length === 0 ? (
          <div className="rounded-2xl bg-surface p-6 text-sm text-muted-foreground shadow-[var(--shadow-card)]">
            No pending PYQ submissions right now. Student-added PYQs via{" "}
            <Link href="/campus" className="text-brand-text hover:underline">
              + Add PYQ
            </Link>{" "}
            will appear here for approval.
          </div>
        ) : (
          <div className="space-y-3">
            {visiblePyqs.map((paper) => (
              <div
                key={paper.id}
                className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-medium capitalize ${
                        paper.status === "approved"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : paper.status === "rejected"
                          ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                          : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {paper.status}
                    </span>
                    <span className="font-mono text-muted-foreground">
                      {paper.code} · {paper.branch} · Sem {paper.semester} · {paper.years}
                    </span>
                    {paper.submittedBy && (
                      <span className="text-faint break-all">by {paper.submittedBy}</span>
                    )}
                  </div>

                  <a
                    href={paper.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-full items-center gap-1.5 text-base font-semibold text-foreground hover:text-brand-text"
                  >
                    <span className="truncate">{paper.subject}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {paper.status !== "approved" && (
                    <button
                      type="button"
                      onClick={() => setPyqStatus(paper.id, "approved")}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                  )}
                  {paper.status !== "approved" && paper.status !== "rejected" && (
                    <button
                      type="button"
                      onClick={() => setPyqStatus(paper.id, "rejected")}
                      className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deletePyq(paper.id, paper.subject)}
                    aria-label={`Delete ${paper.subject}`}
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-background px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      </>
      )}

      {/* Page 2: Tracked Google Users */}
      {adminTab === "users" && (
      <section className="space-y-4">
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
                {filteredUsers.map((u) => {
                  const isProtectedAdmin = Boolean(
                    u.isProtected ||
                      u.isOwner ||
                      PROTECTED_ADMIN_EMAILS.has(u.email.trim().toLowerCase())
                  );
                  return (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium text-foreground">
                      <div className="flex items-center gap-1.5">
                        <span>{u.name}</span>
                        {u.college?.trim() && u.rollNumber?.trim() && (
                          <VerifiedBadge
                            size="sm"
                            title={`Verified student · ${u.college} · Roll: ${u.rollNumber}`}
                          />
                        )}
                        {isProtectedAdmin && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-brand-text">
                            <ShieldCheck className="h-3 w-3" />
                            Admin
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {u.email}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {u.branch || u.college || u.rollNumber ? (
                        <div className="space-y-0.5">
                          {(u.branch || u.college) && (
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
                          )}
                          {u.rollNumber && (
                            <div className="font-mono text-[11px] text-brand-text">
                              Roll: {u.rollNumber}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-faint">Not checked in</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium capitalize ${
                          u.verificationStatus === "verified"
                            ? "bg-brand-soft text-brand-text"
                            : u.verificationStatus === "blocked"
                            ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                            : "bg-surface-2 text-muted-foreground"
                        }`}
                      >
                        {u.verificationStatus === "verified"
                          ? "Verified"
                          : u.verificationStatus === "blocked"
                          ? "Blocked"
                          : "Member"}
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
                        {!isProtectedAdmin && u.verificationStatus !== "blocked" && (
                          <button
                            type="button"
                            onClick={() => setUserStatus(u.id, "blocked")}
                            className="rounded-full bg-surface-2 px-2.5 py-1 font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            Block
                          </button>
                        )}
                        {isProtectedAdmin ? (
                          <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                            Protected
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => deleteUser(u.id, u.email)}
                            className="rounded-full bg-rose-600/15 px-2.5 py-1 font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-600/25 cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      )}

      {/* Removed Resources & PYQs (shown under Catchups & Reviews) */}
      {adminTab === "reviews" && (hiddenResourceSlugs.size > 0 || hiddenPyqIds.size > 0) && (
        <section className="space-y-4 pt-4 border-t border-line">
          <div className="flex items-center gap-2">
            <Trash2 className="h-5 w-5 text-rose-500" />
            <h2 className="text-xl font-semibold">
              Removed Resources &amp; PYQs ({hiddenResourceSlugs.size + hiddenPyqIds.size})
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from(hiddenResourceSlugs).map((slug) => (
              <div
                key={`res-${slug}`}
                className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Resource
                  </div>
                  <div className="truncate font-mono text-xs text-foreground">
                    {slug}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => restoreItem("resource", slug)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-background cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore
                </button>
              </div>
            ))}

            {Array.from(hiddenPyqIds).map((id) => (
              <div
                key={`pyq-${id}`}
                className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    PYQ Paper
                  </div>
                  <div className="truncate font-mono text-xs text-foreground">
                    {id}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => restoreItem("pyq", id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-background cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={
          pendingDelete?.kind === "user"
            ? "Delete user account?"
            : pendingDelete?.kind === "pyq"
            ? "Delete PYQ paper?"
            : "Delete submission?"
        }
        description={
          pendingDelete
            ? pendingDelete.kind === "user"
              ? `Are you sure you want to delete user "${pendingDelete.label}"? This removes their login and profile.`
              : `Are you sure you want to permanently delete "${pendingDelete.label}"?`
            : ""
        }
        confirmLabel="Yes, delete"
        busy={deleting}
        onConfirm={confirmPendingDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
