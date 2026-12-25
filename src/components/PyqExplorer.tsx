"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FileText, Plus, RefreshCw } from "lucide-react";
import {
  DEPARTMENT_HUBS,
  HIT_BRANCHES,
  HIT_PYQS,
  HitBranch,
  PyqPaper,
} from "@/data/makaut";
import { getResourceBySlug } from "@/data/resources";

export function PyqExplorer() {
  const [papers, setPapers] = useState<PyqPaper[]>(HIT_PYQS);
  const [branch, setBranch] = useState<HitBranch | "All">("All");
  const [semester, setSemester] = useState<number | "All">("All");
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const [code, setCode] = useState("");
  const [subject, setSubject] = useState("");
  const [url, setUrl] = useState("");
  const [newBranch, setNewBranch] = useState<HitBranch>("CSE");
  const [newSem, setNewSem] = useState(5);
  const [years, setYears] = useState("2021 – 2025");

  useEffect(() => {
    fetch("/api/pyqs")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.papers) && d.papers.length > 0) {
          setPapers(d.papers);
        }
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    return papers.filter((p) => {
      if (branch !== "All" && p.branch !== branch && p.branch !== "Common") {
        return false;
      }
      if (semester !== "All" && p.semester !== semester) return false;
      return true;
    });
  }, [papers, branch, semester]);

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage("");
    try {
      const res = await fetch("/api/pyqs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSyncMessage(data.detail ?? "Sync check failed.");
        return;
      }
      if (Array.isArray(data.papers)) {
        setPapers(data.papers);
      }
      setSyncMessage(
        data.hitReachable
          ? `Synced with hitcse.in (${data.added ?? 0} new, ${data.count} total PYQs)`
          : `Checked ${data.count} HIT PYQs · offline/cached mode`
      );
    } catch {
      setSyncMessage("Sync check failed.");
    } finally {
      setSyncing(false);
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !subject.trim() || !url.trim()) return;
    const res = await fetch("/api/pyqs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        subject,
        url,
        branch: newBranch,
        semester: newSem,
        years,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.paper) {
      setPapers((prev) => [data.paper, ...prev]);
      setCode("");
      setSubject("");
      setUrl("");
      setShowAdd(false);
    } else {
      setSyncMessage(data.detail ?? "Could not add PYQ paper.");
    }
  };

  return (
    <div className="rounded-3xl bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-text">
            <FileText className="h-4 w-4" />
            <span>HIT &amp; MAKAUT PYQ Archive</span>
          </div>
          <h2 className="text-xl font-semibold">
            Previous Year Question Papers (Sem 1–8)
          </h2>
          <p className="text-sm text-muted-foreground">
            Direct PDFs from HIT Haldia&apos;s official departmental archive (
            <span className="font-mono text-xs">hitcse.in</span> &amp;{" "}
            <span className="font-mono text-xs">ecehithaldia.in</span>). Click{" "}
            <strong>Check updates</strong> to pull newly uploaded PDFs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3.5 py-2 text-xs font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:bg-background cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>{syncing ? "Checking..." : "Check updates"}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add PYQ</span>
          </button>
        </div>
      </div>

      {syncMessage && (
        <div className="rounded-xl bg-surface-2 px-3.5 py-2 text-xs text-muted-foreground">
          {syncMessage}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="grid gap-3 rounded-2xl bg-surface-2 p-4 sm:grid-cols-3"
        >
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Code (e.g. PCC-CS502)"
            className="h-9 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)]"
          />
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject name"
            className="h-9 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)]"
          />
          <input
            required
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="PDF / Drive / GitHub URL"
            className="h-9 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)]"
          />
          <select
            value={newBranch}
            onChange={(e) => setNewBranch(e.target.value as HitBranch)}
            className="h-9 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)]"
          >
            {HIT_BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select
            value={newSem}
            onChange={(e) => setNewSem(Number(e.target.value))}
            className="h-9 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)]"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              value={years}
              onChange={(e) => setYears(e.target.value)}
              placeholder="Years"
              className="h-9 flex-1 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)]"
            />
            <button
              type="submit"
              className="h-9 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground cursor-pointer"
            >
              Save
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(["All", ...HIT_BRANCHES] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBranch(b)}
              className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                branch === b
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface-2 text-muted-foreground hover:text-foreground"
              }`}
            >
              {b}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSemester("All")}
            className={`rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer ${
              semester === "All"
                ? "bg-primary text-primary-foreground"
                : "bg-surface-2 text-muted-foreground hover:text-foreground"
            }`}
          >
            All Sems
          </button>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSemester(s)}
              className={`rounded-full px-2.5 py-1 font-mono text-xs font-medium cursor-pointer ${
                semester === s
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface-2 text-muted-foreground hover:text-foreground"
              }`}
            >
              S{s}
            </button>
          ))}
        </div>
      </div>

      {branch !== "All" && DEPARTMENT_HUBS[branch] && (
        <div className="rounded-2xl bg-surface-2 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-foreground">
                {DEPARTMENT_HUBS[branch].fullName} ({branch})
              </div>
              <p className="text-xs text-muted-foreground">
                {DEPARTMENT_HUBS[branch].notesNote}
              </p>
            </div>
            <a
              href={DEPARTMENT_HUBS[branch].portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-background px-3 py-1.5 text-xs font-medium text-brand-text shadow-[inset_0_0_0_1px_var(--line)] hover:underline shrink-0"
            >
              {DEPARTMENT_HUBS[branch].portalLabel}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-line">
            <span className="text-[11px] font-medium text-faint mr-1">
              Dept resources:
            </span>
            {DEPARTMENT_HUBS[branch].recommendedSlugs.map((slug) => {
              const res = getResourceBySlug(slug);
              if (!res) return null;
              return (
                <Link
                  key={slug}
                  href={`/r/${res.slug}`}
                  className="rounded-full bg-background px-2.5 py-0.5 text-[11.5px] font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-brand-text"
                >
                  {res.title}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {filtered.map((paper) => (
          <div
            key={paper.id}
            className="flex flex-col justify-between rounded-2xl bg-surface-2 p-4 space-y-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="font-mono font-semibold text-brand-text">
                  {paper.code} · Sem {paper.semester}
                </span>
                <span className="rounded-full bg-background px-2 py-0.5 text-muted-foreground">
                  {paper.branch} · {paper.years}
                </span>
              </div>
              <h3 className="mt-1.5 text-sm font-semibold text-foreground">
                {paper.subject}
              </h3>
            </div>

            <div className="flex items-center justify-between border-t border-line pt-2.5 text-xs">
              {paper.resourceSlug ? (
                <Link
                  href={`/r/${paper.resourceSlug}`}
                  className="font-medium text-muted-foreground hover:text-foreground"
                >
                  Study guide →
                </Link>
              ) : (
                <span className="text-faint">Updated {paper.updatedAt}</span>
              )}
              <a
                href={paper.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline"
              >
                Open PYQ
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
