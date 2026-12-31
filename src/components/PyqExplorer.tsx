"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

function getUrlPyqId(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("pyq")?.trim() || null;
}
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  ChevronDown,
  ChevronRight,
  Columns2,
  FileText,
  Folder,
  FolderOpen,
  PenTool,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useSession } from "./AuthProvider";
import { useHiddenItems } from "./HiddenItemsProvider";
import { useSaved } from "./SavedProvider";
import { ConfirmDialog } from "./ConfirmDialog";
import {
  DEPARTMENT_HUBS,
  HIT_BRANCHES,
  HIT_PYQS,
  HitBranch,
  MAKAUT_PYQS,
  PyqPaper,
  SNU_BRANCHES,
} from "@/data/makaut";
import { getResourceBySlug } from "@/data/resources";
import { fuzzyScore } from "@/lib/fuzzy";
import { ShareIconButton } from "./ShareButton";

type GroupByMode = "subject" | "semester" | "year" | "flat";
type ScopeMode = "hit" | "snu" | "makaut";
type SplitRatio = "65-35" | "75-25" | "50-50";

interface ActiveDocument {
  title: string;
  subtitle: string;
  url: string;
  isLocal: boolean;
}

const RATIO_OPTIONS: { id: SplitRatio; label: string; docCols: string; noteCols: string }[] = [
  { id: "65-35", label: "65 / 35", docCols: "lg:col-span-8", noteCols: "lg:col-span-4" },
  { id: "75-25", label: "75 / 25", docCols: "lg:col-span-9", noteCols: "lg:col-span-3" },
  { id: "50-50", label: "50 / 50", docCols: "lg:col-span-6", noteCols: "lg:col-span-6" },
];

function extractYearTokens(yearsText: string): string[] {
  const matches = yearsText.match(/\b(19|20)\d{2}\b/g);
  return matches ? Array.from(new Set(matches)) : [];
}

function matchesYearFilter(yearsText: string, targetYear: string): boolean {
  if (targetYear === "All") return true;
  if (yearsText.includes(targetYear)) return true;
  const targetNum = Number(targetYear);
  if (Number.isNaN(targetNum)) return false;
  const rangeMatch = yearsText.match(/\b((?:19|20)\d{2})\s*[–-]\s*((?:19|20)\d{2})\b/);
  if (rangeMatch) {
    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    return targetNum >= start && targetNum <= end;
  }
  return false;
}

const DEFAULT_PYQ_COLLEGES = [
  "HIT Haldia",
  "Sister Nivedita University (SNU)",
  "MAKAUT",
] as const;
const CUSTOM_COLLEGES_STORAGE_KEY = "achievable.customPyqColleges";

function inferScope(paper: PyqPaper): "hit" | "snu" | "makaut" {
  if (paper.scope) return paper.scope;
  const college = (paper.college ?? "").toLowerCase();
  if (
    paper.id.startsWith("snu-") ||
    college.includes("sister nivedita") ||
    /\bsnu\b/.test(college)
  ) {
    return "snu";
  }
  if (college.includes("makaut")) {
    return "makaut";
  }
  if (
    paper.id.startsWith("makaut-") ||
    paper.url.includes("makaut.com") ||
    paper.url.includes("makautexam.net")
  ) {
    return "makaut";
  }
  return "hit";
}

function matchesBranchFilter(paperBranch: string, selectedBranch: string): boolean {
  if (selectedBranch === "All") return true;
  return paperBranch
    .split(",")
    .map((b) => b.trim())
    .some((b) => b === "Common" || b === selectedBranch);
}

function mergePapers(base: PyqPaper[], remote: PyqPaper[]): PyqPaper[] {
  const scopeByUrl = new Map<string, "hit" | "snu" | "makaut">();
  for (const p of base) {
    if (p.scope) scopeByUrl.set(p.url, p.scope);
  }
  const seen = new Set<string>();
  const merged: PyqPaper[] = [];
  for (const p of [...base, ...remote]) {
    if (seen.has(p.url)) continue;
    seen.add(p.url);
    const resolvedScope = p.scope ?? scopeByUrl.get(p.url) ?? inferScope(p);
    merged.push({ ...p, scope: resolvedScope });
  }
  return merged;
}

export function PyqExplorer({
  defaultScope = "hit",
  lockedScope,
}: {
  defaultScope?: ScopeMode;
  lockedScope?: ScopeMode;
}) {
  const effectiveDefaultScope = lockedScope ?? defaultScope;
  const { data: session } = useSession();
  const isOwner = Boolean(session?.user?.isOwner);
  const { hiddenPyqIds, hideItem } = useHiddenItems();
  const { isBookmarked, toggleBookmark } = useSaved();
  const [papers, setPapers] = useState<PyqPaper[]>(() => [
    ...MAKAUT_PYQS,
    ...HIT_PYQS,
  ]);
  const [scope, setScope] = useState<ScopeMode>(effectiveDefaultScope);
  const [branch, setBranch] = useState<string>("All");
  const [semester, setSemester] = useState<number | "All">("All");
  const [yearFilter, setYearFilter] = useState<string>("All");
  const [subjectFilter, setSubjectFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const deepLinkPyqId = useSyncExternalStore(emptySubscribe, getUrlPyqId, () => null);
  const [groupBy, setGroupBy] = useState<GroupByMode>(
    effectiveDefaultScope === "makaut" ? "semester" : "subject"
  );
  const [expandedSemesters, setExpandedSemesters] = useState<Record<number, boolean>>({});
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});

  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [pendingRemovePaper, setPendingRemovePaper] = useState<PyqPaper | null>(null);
  const [removingPaper, setRemovingPaper] = useState(false);

  const [activeDoc, setActiveDoc] = useState<ActiveDocument | null>(null);
  const [splitOpen, setSplitOpen] = useState(false);
  const [ratio, setRatio] = useState<SplitRatio>("65-35");
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const localObjectUrlRef = useRef<string | null>(null);

  const [code, setCode] = useState("");
  const [subject, setSubject] = useState("");
  const [url, setUrl] = useState("");
  const [newBranches, setNewBranches] = useState<string[]>(["CSE"]);
  const [customBranches, setCustomBranches] = useState<string[]>([]);
  const [newBranchInput, setNewBranchInput] = useState("");
  const [newSem, setNewSem] = useState<number | "">("");
  const [years, setYears] = useState("");
  const [addError, setAddError] = useState("");
  const [collegeOption, setCollegeOption] = useState<string>(
    effectiveDefaultScope === "makaut" ? "MAKAUT" : "HIT Haldia"
  );
  const [customCollege, setCustomCollege] = useState("");
  const [savedCustomColleges, setSavedCustomColleges] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CUSTOM_COLLEGES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedCustomColleges(
            parsed.filter((item): item is string => typeof item === "string" && item.trim() !== "")
          );
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const collegeOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    const pushUnique = (name?: string) => {
      const trimmed = (name ?? "").trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      list.push(trimmed);
    };
    for (const c of DEFAULT_PYQ_COLLEGES) pushUnique(c);
    for (const c of savedCustomColleges) pushUnique(c);
    for (const p of papers) pushUnique(p.college);
    return list;
  }, [savedCustomColleges, papers]);

  useEffect(() => {
    fetch("/api/pyqs")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.papers) && d.papers.length > 0) {
          setPapers(mergePapers([...MAKAUT_PYQS, ...HIT_PYQS], d.papers));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (localObjectUrlRef.current) {
        URL.revokeObjectURL(localObjectUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (activeDoc) {
      workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeDoc]);

  const availableBranches = useMemo(() => {
    if (scope === "makaut") return ["All", ...HIT_BRANCHES];
    const baseBranches: readonly string[] =
      scope === "snu" ? SNU_BRANCHES : HIT_BRANCHES;
    const extras = new Set<string>();
    for (const p of papers) {
      if (inferScope(p) !== scope) continue;
      for (const token of (p.branch ?? "").split(",").map((b) => b.trim())) {
        if (token && token !== "Common" && !baseBranches.includes(token)) {
          extras.add(token);
        }
      }
    }
    return ["All", ...baseBranches, ...Array.from(extras).sort()];
  }, [papers, scope]);

  const activeHub = branch !== "All" ? DEPARTMENT_HUBS[branch as HitBranch] : undefined;

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    for (const p of papers) {
      if (hiddenPyqIds.has(p.id)) continue;
      if (inferScope(p) !== scope) continue;
      if (!matchesBranchFilter(p.branch, branch)) continue;
      if (semester !== "All" && p.semester !== semester) continue;
      if (subjectFilter !== "All" && p.subject !== subjectFilter) continue;
      for (const y of extractYearTokens(p.years)) {
        set.add(y);
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [papers, scope, branch, semester, subjectFilter, hiddenPyqIds]);

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    for (const p of papers) {
      if (hiddenPyqIds.has(p.id)) continue;
      if (inferScope(p) !== scope) continue;
      if (!matchesBranchFilter(p.branch, branch)) continue;
      if (semester !== "All" && p.semester !== semester) continue;
      if (!matchesYearFilter(p.years, yearFilter)) continue;
      set.add(p.subject);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [papers, scope, branch, semester, yearFilter, hiddenPyqIds]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim();
    if (!q && deepLinkPyqId) {
      const exact = papers.find((p) => p.id === deepLinkPyqId && !hiddenPyqIds.has(p.id));
      if (exact) return [exact];
    }
    const matches = papers.filter((p) => {
      if (hiddenPyqIds.has(p.id)) return false;
      if (inferScope(p) !== scope) return false;
      if (!matchesBranchFilter(p.branch, branch)) {
        return false;
      }
      if (semester !== "All" && p.semester !== semester) return false;
      if (!matchesYearFilter(p.years, yearFilter)) return false;
      if (subjectFilter !== "All" && p.subject !== subjectFilter) return false;
      return true;
    });
    if (!q) return matches;
    return matches
      .map((p) => ({
        paper: p,
        score:
          p.id === q
            ? 1000
            : fuzzyScore(q, [
                p.id,
                p.code,
                p.subject,
                p.college ?? "",
                p.branch,
                p.years,
                `sem ${p.semester} semester ${p.semester} s${p.semester}`,
              ]),
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.paper);
  }, [papers, scope, branch, semester, yearFilter, subjectFilter, searchQuery, hiddenPyqIds, deepLinkPyqId]);

  const grouped = useMemo(() => {
    if (groupBy === "flat") {
      return [{ key: "All PYQ Papers", items: filtered }];
    }
    const map = new Map<string, PyqPaper[]>();
    for (const paper of filtered) {
      const key =
        groupBy === "subject"
          ? paper.subject
          : groupBy === "semester"
          ? `Semester ${paper.semester}`
          : paper.years;
      const list = map.get(key) ?? [];
      list.push(paper);
      map.set(key, list);
    }
    const entries = Array.from(map.entries()).map(([key, items]) => ({ key, items }));
    if (groupBy === "semester") {
      entries.sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }));
    } else if (groupBy === "year") {
      entries.sort((a, b) => b.key.localeCompare(a.key));
    } else {
      entries.sort((a, b) => a.key.localeCompare(b.key));
    }
    return entries;
  }, [filtered, groupBy]);

  const semesterFolders = useMemo(() => {
    if (groupBy !== "semester") return [];
    const semMap = new Map<number, Map<string, PyqPaper[]>>();
    for (const paper of filtered) {
      let subjMap = semMap.get(paper.semester);
      if (!subjMap) {
        subjMap = new Map<string, PyqPaper[]>();
        semMap.set(paper.semester, subjMap);
      }
      const list = subjMap.get(paper.subject) ?? [];
      list.push(paper);
      subjMap.set(paper.subject, list);
    }
    return Array.from(semMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([semNum, subjMap]) => {
        const subjects = Array.from(subjMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([subjName, items]) => {
            const sortedItems = [...items].sort((a, b) =>
              b.years.localeCompare(a.years, undefined, { numeric: true })
            );
            const codes = Array.from(new Set(sortedItems.map((i) => i.code))).slice(0, 2);
            const branches = Array.from(new Set(sortedItems.map((i) => i.branch)));
            const allYears = sortedItems
              .flatMap((i) => extractYearTokens(i.years))
              .sort();
            const yearsRange =
              allYears.length > 1
                ? `${allYears[0]} – ${allYears[allYears.length - 1]}`
                : sortedItems[0]?.years ?? "";
            return {
              subject: subjName,
              codes,
              branches,
              yearsRange,
              items: sortedItems,
            };
          });
        const totalPapers = subjects.reduce((acc, s) => acc + s.items.length, 0);
        return {
          semester: semNum,
          subjects,
          totalPapers,
        };
      });
  }, [filtered, groupBy]);

  const openLocalPdfFile = (file: File) => {
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
    }
    const objectUrl = URL.createObjectURL(file);
    localObjectUrlRef.current = objectUrl;
    setActiveDoc({
      title: file.name,
      subtitle: `Local Drive PDF · ${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      url: objectUrl,
      isLocal: true,
    });
    setSplitOpen(true);
  };

  const handleLocalFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    openLocalPdfFile(file);
    e.target.value = "";
  };

  const openRemotePaper = (paper: PyqPaper, withNotes = false) => {
    setActiveDoc({
      title: `${paper.code} — ${paper.subject}`,
      subtitle: `${paper.branch} · Sem ${paper.semester} · ${paper.years}`,
      url: paper.url,
      isLocal: false,
    });
    if (withNotes) {
      setSplitOpen(true);
    }
  };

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
        setPapers(mergePapers([...MAKAUT_PYQS, ...HIT_PYQS], data.papers));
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
    setAddError("");

    const trimmedCode = code.trim();
    const trimmedSubject = subject.trim();
    const trimmedUrl = url.trim();
    const trimmedYears = years.trim();
    const resolvedCollege =
      collegeOption === "__other__" ? customCollege.trim() : collegeOption.trim();

    if (resolvedCollege.length < 2) {
      setAddError("Please enter a valid college / university name.");
      return;
    }
    if (trimmedCode.length < 2 || trimmedCode.length > 30) {
      setAddError("Invalid paper code: enter 2–30 characters (e.g. PCC-CS502).");
      return;
    }
    if (trimmedSubject.length < 2 || trimmedSubject.length > 160) {
      setAddError("Invalid subject name: enter 2–160 characters.");
      return;
    }
    let validUrl = false;
    try {
      const parsed = new URL(trimmedUrl);
      validUrl =
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        parsed.hostname.includes(".");
    } catch {
      validUrl = false;
    }
    if (!validUrl) {
      setAddError("Invalid URL: enter a valid http:// or https:// link.");
      return;
    }
    if (
      newSem === "" ||
      !Number.isInteger(newSem) ||
      newSem < 1 ||
      newSem > 8
    ) {
      setAddError("Invalid semester: please select Semester 1 to 8.");
      return;
    }
    if (!/^(?:19\d{2}|20\d{2})(?:\s*[-–]\s*(?:19\d{2}|20\d{2}))?$/.test(trimmedYears)) {
      setAddError("Invalid year: use YYYY or YYYY-YYYY (e.g. 2021-2022).");
      return;
    }

    const isDefault = DEFAULT_PYQ_COLLEGES.some(
      (c) => c.toLowerCase() === resolvedCollege.toLowerCase()
    );
    if (!isDefault) {
      setSavedCustomColleges((prev) => {
        const exists = prev.some(
          (c) => c.toLowerCase() === resolvedCollege.toLowerCase()
        );
        const next = exists ? prev : [...prev, resolvedCollege];
        try {
          window.localStorage.setItem(
            CUSTOM_COLLEGES_STORAGE_KEY,
            JSON.stringify(next)
          );
        } catch {
          // ignore storage errors
        }
        return next;
      });
    }

    const res = await fetch("/api/pyqs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: trimmedCode,
        subject: trimmedSubject,
        url: trimmedUrl,
        branch: (newBranches.length > 0 ? newBranches : ["CSE"]).join(", "),
        semester: newSem,
        years: trimmedYears,
        college: resolvedCollege,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.paper) {
      if (data.pendingReview || data.paper.status === "pending") {
        setSyncMessage(
          "PYQ submitted for admin review. It will appear here once approved."
        );
      } else {
        const addedPaper: PyqPaper = {
          ...data.paper,
          college: data.paper.college ?? resolvedCollege,
          scope:
            data.paper.scope ??
            inferScope({ ...data.paper, college: data.paper.college ?? resolvedCollege }),
        };
        setPapers((prev) => [addedPaper, ...prev]);
        setSyncMessage("PYQ paper added to the archive.");
      }
      setCode("");
      setSubject("");
      setUrl("");
      setNewSem("");
      setYears("");
      setAddError("");
      setCollegeOption(resolvedCollege);
      setCustomCollege("");
      setShowAdd(false);
    } else {
      setAddError(data.detail ?? data.error ?? "Could not add PYQ paper.");
    }
  };

  const confirmRemovePyq = async () => {
    if (!pendingRemovePaper) return;
    setRemovingPaper(true);
    try {
      const ok = await hideItem("pyq", pendingRemovePaper.id);
      if (ok) {
        setPapers((prev) => prev.filter((p) => p.id !== pendingRemovePaper.id));
        setPendingRemovePaper(null);
      }
    } finally {
      setRemovingPaper(false);
    }
  };

  const activeRatio = RATIO_OPTIONS.find((r) => r.id === ratio) ?? RATIO_OPTIONS[0];

  return (
    <div
      id="pyqs"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setIsDraggingPdf(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDraggingPdf(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingPdf(false);
        const file = e.dataTransfer.files?.[0];
        if (file && (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"))) {
          openLocalPdfFile(file);
        }
      }}
      className={`rounded-2xl sm:rounded-3xl bg-surface p-4 sm:p-8 shadow-[var(--shadow-card)] space-y-5 sm:space-y-6 transition-all ${
        isDraggingPdf ? "ring-2 ring-indigo-500 bg-indigo-500/5" : ""
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleLocalFileChange}
        className="hidden"
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-text">
            <FileText className="h-4 w-4" />
            <span>
              {lockedScope === "hit"
                ? "HIT PYQ Archive"
                : lockedScope === "makaut"
                ? "MAKAUT B.Tech PYQ Archive"
                : "HIT & MAKAUT PYQ Archive"}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold">
            Previous Year Question Papers (Sem 1–8)
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Segregated by subject, semester, branch, and year. Open archive PDFs or pick a PDF from
            your local drive with side-by-side Excalidraw notes.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-2 text-xs font-medium text-brand-text ring-1 ring-indigo-500/30 hover:bg-indigo-500/20 cursor-pointer"
          >
            <FolderOpen className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Open Local PDF</span>
          </button>
          <button
            type="button"
            onClick={() => setSplitOpen((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-surface-2 px-3 py-2 text-xs font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:bg-background cursor-pointer"
          >
            <PenTool className="h-3.5 w-3.5 shrink-0 text-brand-text" />
            <span className="truncate">{splitOpen ? "Hide Excalidraw" : "Excalidraw Notes"}</span>
          </button>
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-surface-2 px-3 py-2 text-xs font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:bg-background cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${syncing ? "animate-spin" : ""}`} />
            <span className="truncate">{syncing ? "Checking..." : "Check updates"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowAdd((prev) => {
                const next = !prev;
                if (next) {
                  if (scope === "snu") setCollegeOption("Sister Nivedita University (SNU)");
                  else if (scope === "makaut") setCollegeOption("MAKAUT");
                  else setCollegeOption("HIT Haldia");
                  if (branch !== "All") setNewBranches([branch]);
                  if (semester !== "All") setNewSem(semester);
                  if (!years.trim()) setYears("2025-26");
                }
                return next;
              });
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-medium text-primary-foreground cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Add PYQ</span>
          </button>
        </div>
      </div>

      {syncMessage && (
        <div className="rounded-xl bg-surface-2 px-3.5 py-2 text-xs text-muted-foreground">
          {syncMessage}
        </div>
      )}

      {(activeDoc || splitOpen) && (
        <div
          ref={workspaceRef}
          className="rounded-2xl border border-indigo-500/30 bg-surface-2/60 p-3 sm:p-4 space-y-3"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-foreground">
                {activeDoc ? activeDoc.title : "Excalidraw PYQ Scratchpad"}
              </div>
              <div className="truncate text-[11px] text-muted-foreground">
                {activeDoc
                  ? activeDoc.subtitle
                  : "Open any PYQ or Local PDF to view it side-by-side with Excalidraw."}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {activeDoc && splitOpen && (
                <div className="hidden lg:flex items-center gap-1 rounded-full border border-line bg-surface p-1">
                  {RATIO_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRatio(opt.id)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        ratio === opt.id
                          ? "bg-foreground text-background"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-brand-text hover:bg-indigo-500/20 cursor-pointer"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Open Local PDF</span>
              </button>

              {activeDoc && (
                <button
                  type="button"
                  onClick={() => setSplitOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-95 cursor-pointer"
                >
                  {splitOpen ? <Columns2 className="h-3.5 w-3.5" /> : <PenTool className="h-3.5 w-3.5" />}
                  <span>{splitOpen ? "Close Side Notes" : "Open Side-by-Side Notes"}</span>
                </button>
              )}

              {activeDoc && (
                <a
                  href={activeDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-brand-text hover:underline"
                >
                  <span>{activeDoc.isLocal ? "Open PDF Tab" : "Open Official Tab"}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setActiveDoc(null);
                  setSplitOpen(false);
                }}
                aria-label="Close PYQ workspace"
                className="rounded-full border border-line bg-surface p-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className={activeDoc && splitOpen ? "grid grid-cols-1 gap-4 lg:grid-cols-12" : "block"}>
            {activeDoc && (
              <div
                className={`min-w-0 overflow-hidden rounded-2xl border border-line bg-white dark:bg-black ${
                  splitOpen ? activeRatio.docCols : ""
                }`}
              >
                <iframe
                  src={activeDoc.url}
                  title={activeDoc.title}
                  className="h-[50dvh] sm:h-[68vh] w-full"
                />
              </div>
            )}

            {splitOpen && (
              <div
                className={`min-w-0 overflow-hidden rounded-2xl border border-line bg-surface ${
                  activeDoc ? activeRatio.noteCols : "w-full"
                }`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-2 px-3 py-2 text-[11px] text-muted-foreground">
                  <span className="truncate font-medium text-foreground">
                    Excalidraw Notes (auto-saved in your browser)
                  </span>
                  <a
                    href="https://excalidraw.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-brand-text hover:underline"
                  >
                    <span>Full Excalidraw</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
                <iframe
                  src="https://excalidraw.com/"
                  title="Excalidraw PYQ Notes"
                  className="h-[50dvh] sm:h-[68vh] w-full border-0"
                  allow="clipboard-read; clipboard-write"
                />
              </div>
            )}
          </div>

          {activeDoc && !activeDoc.isLocal && (
            <p className="text-center text-[11px] text-muted-foreground">
              Viewing inside CampusHive. If a portal or PDF restricts embedded framing, use{" "}
              <a
                href={activeDoc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand-text hover:underline"
              >
                Open Official Tab
              </a>{" "}
              above.
            </p>
          )}
        </div>
      )}

      {showAdd && (
        <form
          noValidate
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 rounded-2xl bg-surface-2 p-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <input
            value={code}
            onChange={(e) => {
              const val = e.target.value;
              setCode(val);
              if (newSem === "") {
                const m = val.match(/(?:^|[-_\s])(?:[A-Z]{2,4}[-_]?)?([1-8])0\d/i);
                if (m) setNewSem(Number(m[1]));
              }
            }}
            placeholder="Code (e.g. PCC-CS502)"
            className="h-9 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)]"
          />
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject name"
            className="h-9 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)]"
          />
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="PDF / Drive / GitHub URL"
            className="h-9 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)]"
          />
          <div className="sm:col-span-2 lg:col-span-3 flex flex-col gap-2 rounded-lg bg-background px-3 py-2 shadow-[inset_0_0_0_1px_var(--line)]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground mr-1">
                Branches:
              </span>
              {(() => {
                const activeCollege =
                  collegeOption === "__other__" ? customCollege : collegeOption;
                const isSnu =
                  activeCollege.toLowerCase().includes("sister nivedita") ||
                  /\bsnu\b/i.test(activeCollege);
                const baseList: readonly string[] = isSnu
                  ? SNU_BRANCHES
                  : HIT_BRANCHES;
                const combined = Array.from(
                  new Set([...baseList, ...customBranches, "Common"])
                );
                return combined.map((b) => {
                  const selected = newBranches.includes(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => {
                        setNewBranches((prev) => {
                          if (b === "Common") return ["Common"];
                          const withoutCommon = prev.filter((x) => x !== "Common");
                          if (withoutCommon.includes(b)) {
                            return withoutCommon.length > 1
                              ? withoutCommon.filter((x) => x !== b)
                              : withoutCommon;
                          }
                          return [...withoutCommon, b];
                        });
                      }}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        selected
                          ? "bg-indigo-500/20 text-brand-text ring-1 ring-indigo-500/40"
                          : "bg-surface-2 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {b}
                    </button>
                  );
                });
              })()}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newBranchInput}
                onChange={(e) => setNewBranchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const trimmed = newBranchInput.trim();
                    if (!trimmed) return;
                    setCustomBranches((prev) =>
                      prev.includes(trimmed) ? prev : [...prev, trimmed]
                    );
                    setNewBranches((prev) => {
                      const withoutCommon = prev.filter((x) => x !== "Common");
                      return withoutCommon.includes(trimmed)
                        ? withoutCommon
                        : [...withoutCommon, trimmed];
                    });
                    setNewBranchInput("");
                  }
                }}
                placeholder="Add new branch (e.g. Robotics)"
                className="h-7 flex-1 rounded-md bg-surface-2 px-2.5 text-[11px] shadow-[inset_0_0_0_1px_var(--line)]"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = newBranchInput.trim();
                  if (!trimmed) return;
                  setCustomBranches((prev) =>
                    prev.includes(trimmed) ? prev : [...prev, trimmed]
                  );
                  setNewBranches((prev) => {
                    const withoutCommon = prev.filter((x) => x !== "Common");
                    return withoutCommon.includes(trimmed)
                      ? withoutCommon
                      : [...withoutCommon, trimmed];
                  });
                  setNewBranchInput("");
                }}
                className="h-7 rounded-md bg-surface-2 px-2.5 text-[11px] font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:bg-surface-3 cursor-pointer"
              >
                + Add Branch
              </button>
            </div>
          </div>
          <select
            required
            value={newSem}
            onChange={(e) => setNewSem(e.target.value ? Number(e.target.value) : "")}
            className={`h-9 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)] ${
              newSem === "" ? "text-muted-foreground" : ""
            }`}
          >
            <option value="" disabled>
              Semester
            </option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
          </select>
          <select
            value={collegeOption}
            onChange={(e) => setCollegeOption(e.target.value)}
            aria-label="College or university"
            className="h-9 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)]"
          >
            {collegeOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="__other__">Other (specify)...</option>
          </select>
          {collegeOption === "__other__" && (
            <input
              required
              value={customCollege}
              onChange={(e) => setCustomCollege(e.target.value)}
              placeholder="Enter college / university name"
              className="h-9 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)]"
            />
          )}
          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["2025-26", "2024-25", "2023-24"] as const).map((yp) => (
                <button
                  key={yp}
                  type="button"
                  onClick={() => setYears(yp)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    years === yp
                      ? "bg-indigo-500/20 text-brand-text ring-1 ring-indigo-500/40"
                      : "bg-background text-muted-foreground hover:text-foreground shadow-[inset_0_0_0_1px_var(--line)]"
                  }`}
                >
                  {yp}
                </button>
              ))}
            </div>
            <input
              value={years}
              onChange={(e) => setYears(e.target.value)}
              placeholder="Year (e.g. 2025-26)"
              className="h-9 min-w-[140px] flex-1 rounded-lg bg-background px-3 text-xs shadow-[inset_0_0_0_1px_var(--line)]"
            />
            <button
              type="submit"
              className="h-9 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground cursor-pointer"
            >
              Save
            </button>
          </div>
          {addError && (
            <div className="sm:col-span-2 lg:col-span-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {addError}
            </div>
          )}
        </form>
      )}

      {/* Archive Scope Toggle (hidden when section is locked to HIT or MAKAUT) */}
      {!lockedScope && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:flex-wrap sm:items-center">
            {(
              [
                { id: "hit", label: "HIT Haldia PYQs" },
                { id: "snu", label: "SNU (Sister Nivedita)" },
                { id: "makaut", label: "MAKAUT University PYQs" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setScope(item.id);
                  setBranch("All");
                  setSubjectFilter("All");
                  setYearFilter("All");
                  setGroupBy(item.id === "makaut" ? "semester" : "subject");
                }}
                className={`rounded-full px-3 py-1.5 text-center text-xs font-medium transition-colors cursor-pointer ${
                  scope === item.id
                    ? "bg-indigo-500/15 text-brand-text ring-1 ring-indigo-500/40"
                    : "bg-surface-2 text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {(branch !== "All" ||
            semester !== "All" ||
            yearFilter !== "All" ||
            subjectFilter !== "All" ||
            searchQuery.trim() !== "") && (
            <button
              type="button"
              onClick={() => {
                setBranch("All");
                setSemester("All");
                setYearFilter("All");
                setSubjectFilter("All");
                setSearchQuery("");
              }}
              className="text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      )}

      {/* Search & Subject / Year / Group-by Controls */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search subject, code, year..."
            className="h-9 w-full rounded-xl bg-surface-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
          />
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          aria-label="Filter by subject"
          className="h-9 w-full min-w-0 rounded-xl bg-surface-2 px-3 text-xs text-foreground shadow-[inset_0_0_0_1px_var(--line)]"
        >
          <option value="All">All Subjects ({availableSubjects.length})</option>
          {availableSubjects.map((subj) => (
            <option key={subj} value={subj}>
              {subj}
            </option>
          ))}
        </select>

        <select
          value={yearFilter}
          onChange={(e) => {
            setYearFilter(e.target.value);
            setSubjectFilter("All");
          }}
          aria-label="Filter by year"
          className="h-9 w-full min-w-0 rounded-xl bg-surface-2 px-3 text-xs text-foreground shadow-[inset_0_0_0_1px_var(--line)]"
        >
          <option value="All">All Years</option>
          {availableYears.map((yr) => (
            <option key={yr} value={yr}>
              {yr}
            </option>
          ))}
        </select>

        <select
          value={groupBy}
          onChange={(e) => setGroupBy(e.target.value as GroupByMode)}
          aria-label="Segregate PYQs by"
          className="h-9 w-full min-w-0 rounded-xl bg-surface-2 px-3 text-xs text-foreground shadow-[inset_0_0_0_1px_var(--line)]"
        >
          <option value="subject">Group: By Subject</option>
          <option value="semester">Group: Sem → Subject Folders</option>
          <option value="year">Group: By Year</option>
          <option value="flat">Group: All Together</option>
        </select>
      </div>

      {/* Branch & Semester Pills */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {availableBranches.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                setBranch(b);
                setSubjectFilter("All");
              }}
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
            onClick={() => {
              setSemester("All");
              setSubjectFilter("All");
            }}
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
              onClick={() => {
                setSemester(s);
                setSubjectFilter("All");
              }}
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

      {activeHub && (
        <div className="rounded-2xl bg-surface-2 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-foreground">
                {activeHub.fullName} ({branch})
              </div>
              <p className="text-xs text-muted-foreground">
                {activeHub.notesNote}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setActiveDoc({
                    title: `${activeHub.fullName} (${branch})`,
                    subtitle: activeHub.portalLabel,
                    url: activeHub.portalUrl,
                    isLocal: false,
                  })
                }
                className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-brand-text ring-1 ring-indigo-500/30 hover:bg-indigo-500/20 cursor-pointer"
              >
                <span>Open {activeHub.portalLabel}</span>
              </button>
              <a
                href={activeHub.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
              >
                <span>Official</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-line">
            <span className="text-[11px] font-medium text-faint mr-1">
              Dept playlists &amp; resources:
            </span>
            {activeHub.recommendedSlugs.map((slug) => {
              const res = getResourceBySlug(slug);
              if (!res) return null;
              return (
                <Link
                  key={slug}
                  href={`/r/${res.slug}`}
                  className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-0.5 text-[11.5px] font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-brand-text"
                >
                  <span>{res.title}</span>
                  {res.embedPlaylistId && (
                    <span className="rounded-full bg-indigo-500/15 px-1.5 py-0.2 text-[10px] font-semibold text-brand-text">
                      Playlist
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-surface-2 p-8 text-center text-xs text-muted-foreground space-y-3">
          <p>
            No PYQ papers matched those filters. Try clearing the search, year, or subject filter—or open a PDF directly from your local drive.
          </p>
          <button
            type="button"
            onClick={() => {
              setBranch("All");
              setSemester("All");
              setYearFilter("All");
              setSubjectFilter("All");
              setSearchQuery("");
            }}
            className="inline-flex items-center rounded-full bg-background px-3.5 py-1.5 text-xs font-medium text-brand-text shadow-[inset_0_0_0_1px_var(--line)] hover:underline cursor-pointer"
          >
            Reset all filters
          </button>
        </div>
      ) : groupBy === "semester" ? (
        <div className="space-y-3">
          {semesterFolders.map((semFolder) => {
            const forceExpandSem =
              semester !== "All" ||
              searchQuery.trim().length > 0 ||
              subjectFilter !== "All";
            const isSemOpen = forceExpandSem || !!expandedSemesters[semFolder.semester];
            return (
              <div
                key={semFolder.semester}
                className="overflow-hidden rounded-2xl border border-line bg-surface-2"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedSemesters((prev) => ({
                      ...prev,
                      [semFolder.semester]: !isSemOpen,
                    }))
                  }
                  className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3.5 py-3 sm:px-4 text-left transition-colors hover:bg-background/50 cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    {isSemOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    {isSemOpen ? (
                      <FolderOpen className="h-4 w-4 shrink-0 text-brand-text" />
                    ) : (
                      <Folder className="h-4 w-4 shrink-0 text-brand-text" />
                    )}
                    <span className="text-sm font-semibold text-foreground">
                      Semester {semFolder.semester}
                    </span>
                    {semFolder.semester <= 2 && (
                      <span className="rounded-full bg-background px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground whitespace-nowrap">
                        1st Year Common
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 pl-6 sm:pl-0 shrink-0 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                    <span>{semFolder.subjects.length} subjects</span>
                    <span>·</span>
                    <span>{semFolder.totalPapers} papers</span>
                  </div>
                </button>

                {isSemOpen && (
                  <div className="border-t border-line bg-background/40 p-2.5 sm:p-4">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {semFolder.subjects.map((subjFolder) => {
                        const subjKey = `${semFolder.semester}::${subjFolder.subject}`;
                        const forceExpandSubj =
                          searchQuery.trim().length > 0 || subjectFilter !== "All";
                        const isSubjOpen = forceExpandSubj || !!expandedSubjects[subjKey];
                        return (
                          <div
                            key={subjKey}
                            className={`min-w-0 rounded-xl border border-line bg-surface transition-colors ${
                              isSubjOpen ? "sm:col-span-2" : ""
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSubjects((prev) => ({
                                  ...prev,
                                  [subjKey]: !isSubjOpen,
                                }))
                              }
                              className="flex w-full items-start sm:items-center justify-between gap-2 px-3 py-2.5 sm:px-3.5 text-left hover:bg-surface-2/60 rounded-xl cursor-pointer"
                            >
                              <div className="flex items-start sm:items-center gap-2 min-w-0">
                                {isSubjOpen ? (
                                  <ChevronDown className="h-3.5 w-3.5 shrink-0 mt-0.5 sm:mt-0 text-muted-foreground" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5 shrink-0 mt-0.5 sm:mt-0 text-muted-foreground" />
                                )}
                                {isSubjOpen ? (
                                  <FolderOpen className="h-3.5 w-3.5 shrink-0 mt-0.5 sm:mt-0 text-indigo-400" />
                                ) : (
                                  <Folder className="h-3.5 w-3.5 shrink-0 mt-0.5 sm:mt-0 text-indigo-400" />
                                )}
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-foreground leading-snug break-words sm:truncate">
                                    {subjFolder.subject}
                                  </div>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10.5px] text-muted-foreground">
                                    <span className="font-mono text-brand-text">
                                      {subjFolder.codes.join(", ")}
                                    </span>
                                    <span>·</span>
                                    <span>{subjFolder.branches.join("/")}</span>
                                    {subjFolder.yearsRange && (
                                      <>
                                        <span>·</span>
                                        <span>{subjFolder.yearsRange}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 font-mono text-[10.5px] text-muted-foreground">
                                {subjFolder.items.length}
                              </span>
                            </button>

                            {isSubjOpen && (
                              <div className="border-t border-line divide-y divide-line/60 px-3 sm:px-3.5 py-1.5">
                                {subjFolder.items.map((paper) => (
                                  <div
                                    key={paper.id}
                                    className="flex flex-col gap-2 py-2.5 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
                                  >
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                                      <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                      <span className="font-mono font-semibold text-foreground">
                                        {paper.years}
                                      </span>
                                      <span className="font-mono text-[11px] text-brand-text break-all">
                                        {paper.code}
                                      </span>
                                      <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] text-muted-foreground">
                                        {paper.branch}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 pl-5 sm:pl-0">
                                      <button
                                        type="button"
                                        onClick={() => openRemotePaper(paper, false)}
                                        className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2.5 py-1 sm:bg-transparent sm:p-0 font-medium text-brand-text hover:underline cursor-pointer"
                                      >
                                        <span>Open PYQ</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openRemotePaper(paper, true)}
                                        className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 sm:bg-transparent sm:p-0 text-muted-foreground hover:text-foreground cursor-pointer"
                                      >
                                        <PenTool className="h-3 w-3" />
                                        <span>Notes</span>
                                      </button>
                                      <a
                                        href={paper.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-0.5 rounded-full bg-surface-2 px-2.5 py-1 sm:bg-transparent sm:p-0 text-muted-foreground hover:text-foreground"
                                      >
                                        <span>Official</span>
                                        <ArrowUpRight className="h-3 w-3" />
                                      </a>
                                      {isOwner && (
                                        <button
                                          type="button"
                                          onClick={() => setPendingRemovePaper(paper)}
                                          title={`Remove ${paper.subject}`}
                                          aria-label={`Remove ${paper.subject}`}
                                          className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-1 sm:bg-transparent sm:p-0 text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                          <span>Remove</span>
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map((group) => (
            <div key={group.key} className="space-y-3">
              {groupBy !== "flat" && (
                <div className="flex items-center justify-between border-b border-line pb-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    {group.key}
                  </h3>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {group.items.length} {group.items.length === 1 ? "paper" : "papers"}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {group.items.map((paper) => (
                  <div
                    key={paper.id}
                    className="flex min-w-0 flex-col justify-between rounded-2xl bg-surface-2 p-4 space-y-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                        <span className="font-mono font-semibold text-brand-text">
                          {paper.code} · Sem {paper.semester}
                        </span>
                        <span className="rounded-full bg-background px-2 py-0.5 text-muted-foreground">
                          {paper.branch} · {paper.years}
                        </span>
                      </div>
                      <h4 className="mt-1.5 text-sm font-semibold text-foreground break-words">
                        {paper.subject}
                      </h4>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs">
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

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            toggleBookmark({
                              key: `pyq:${paper.id}`,
                              kind: "pyq",
                              title: paper.subject,
                              subtitle: `${paper.branch} · Sem ${paper.semester} · ${paper.years}`,
                              url: paper.url,
                              meta: paper.code,
                            })
                          }
                          title={isBookmarked(`pyq:${paper.id}`) ? "Remove from saved" : "Save PYQ"}
                          aria-label={isBookmarked(`pyq:${paper.id}`) ? "Remove from saved" : "Save PYQ"}
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${
                            isBookmarked(`pyq:${paper.id}`)
                              ? "bg-brand-soft text-brand-text"
                              : "bg-surface text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Bookmark
                            className={`h-3.5 w-3.5 ${
                              isBookmarked(`pyq:${paper.id}`) ? "fill-current" : ""
                            }`}
                          />
                        </button>
                        <ShareIconButton
                          title={`${paper.subject} (${paper.code})`}
                          path={`/campus?pyq=${encodeURIComponent(paper.id)}`}
                        />
                        <button
                          type="button"
                          onClick={() => openRemotePaper(paper, false)}
                          className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline cursor-pointer"
                        >
                          <span>Open PYQ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openRemotePaper(paper, true)}
                          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          <PenTool className="h-3 w-3" />
                          <span>Notes</span>
                        </button>
                        <a
                          href={paper.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-muted-foreground hover:text-foreground"
                        >
                          <span>Official</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => setPendingRemovePaper(paper)}
                            title={`Remove ${paper.subject}`}
                            aria-label={`Remove ${paper.subject}`}
                            className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingRemovePaper)}
        title="Remove PYQ paper?"
        description={
          pendingRemovePaper
            ? `Are you sure you want to remove "${pendingRemovePaper.subject}" (${pendingRemovePaper.code})? You can restore it later from the Admin Console.`
            : ""
        }
        confirmLabel="Yes, remove"
        busy={removingPaper}
        onConfirm={confirmRemovePyq}
        onCancel={() => setPendingRemovePaper(null)}
      />
    </div>
  );
}
