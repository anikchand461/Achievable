"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Check, Copy, Search, X } from "lucide-react";
import { useSession } from "@/components/AuthProvider";
import { UnlockMoreCard } from "@/components/UnlockMoreCard";
import extraThumbnails from "@/data/extra-thumbnails.json";

const EXTRA_THUMBNAILS = extraThumbnails as Record<string, string | undefined>;

const GUEST_SHEET_LIMIT = 3;

type Category =
  | "All"
  | "Languages"
  | "Web & Backend"
  | "CS & Data"
  | "Tools & DevOps"
  | "System Design & Prep";

interface Snippet {
  label: string;
  code: string;
}

interface CheatSheet {
  id: string;
  title: string;
  source: string;
  category: Exclude<Category, "All">;
  summary: string;
  url: string;
  snippets: Snippet[];
}

const CATEGORIES: Category[] = [
  "All",
  "Languages",
  "Web & Backend",
  "CS & Data",
  "Tools & DevOps",
  "System Design & Prep",
];

const CHEAT_SHEETS: CheatSheet[] = [
  {
    id: "python",
    title: "Python 3",
    source: "QuickRef.me (MIT)",
    category: "Languages",
    summary: "Data types, comprehensions, slicing, OOP, file I/O, and stdlib.",
    url: "https://quickref.me/python",
    snippets: [
      { label: "List Comprehension & Dict", code: "squares = [x*x for x in range(10) if x % 2 == 0]\ncounts = {k: v for k, v in [('a', 1), ('b', 2)]}" },
      { label: "File I/O", code: "with open('data.txt', 'r', encoding='utf-8') as f:\n    lines = [line.strip() for line in f]" },
    ],
  },
  {
    id: "c",
    title: "C Programming",
    source: "QuickRef.me (MIT)",
    category: "Languages",
    summary: "Pointers, memory allocation, structs, strings, and preprocessor.",
    url: "https://quickref.me/c",
    snippets: [
      { label: "Dynamic Array (malloc/free)", code: "int *arr = (int *)malloc(n * sizeof(int));\nif (!arr) return 1;\nfree(arr);" },
      { label: "Struct & Pointer", code: "typedef struct { int id; char name[32]; } Student;\nStudent s = {1, \"Aarav\"};" },
    ],
  },
  {
    id: "cpp",
    title: "C++ & STL",
    source: "QuickRef.me (MIT)",
    category: "Languages",
    summary: "Vectors, maps, sets, algorithms, templates, and competitive coding.",
    url: "https://quickref.me/cpp",
    snippets: [
      { label: "Fast I/O & Sort", code: "ios::sync_with_stdio(false); cin.tie(nullptr);\nsort(v.begin(), v.end(), greater<int>());" },
      { label: "Unordered Map & Priority Queue", code: "unordered_map<string, int> freq;\npriority_queue<int, vector<int>, greater<int>> minHeap;" },
    ],
  },
  {
    id: "java",
    title: "Java",
    source: "QuickRef.me (MIT)",
    category: "Languages",
    summary: "OOP, Collections, Streams, exception handling, and generics.",
    url: "https://quickref.me/java",
    snippets: [
      { label: "HashMap & ArrayList", code: "Map<String, Integer> map = new HashMap<>();\nmap.put(\"dsa\", map.getOrDefault(\"dsa\", 0) + 1);" },
      { label: "Streams Filter & Map", code: "List<Integer> evens = list.stream().filter(x -> x % 2 == 0).toList();" },
    ],
  },
  {
    id: "javascript",
    title: "JavaScript (ES6+)",
    source: "QuickRef.me (MIT)",
    category: "Web & Backend",
    summary: "Async/await, promises, array methods, destructuring, and DOM.",
    url: "https://quickref.me/javascript",
    snippets: [
      { label: "Async Fetch", code: "const res = await fetch('/api/data');\nif (!res.ok) throw new Error('Request failed');\nconst data = await res.json();" },
      { label: "Array Map / Filter / Reduce", code: "const total = items.filter(x => x.active).reduce((acc, x) => acc + x.price, 0);" },
    ],
  },
  {
    id: "react",
    title: "React",
    source: "DevHints.io (MIT)",
    category: "Web & Backend",
    summary: "Hooks, component patterns, props, effects, and state updates.",
    url: "https://devhints.io/react",
    snippets: [
      { label: "useState & useEffect", code: "const [count, setCount] = useState(0);\nuseEffect(() => { document.title = `Count: ${count}`; }, [count]);" },
    ],
  },
  {
    id: "sql",
    title: "SQL & Joins",
    source: "QuickRef.me (MIT)",
    category: "CS & Data",
    summary: "SELECT, JOINs, GROUP BY, window functions, indexes, and DDL.",
    url: "https://quickref.me/mysql",
    snippets: [
      { label: "JOIN + GROUP BY + HAVING", code: "SELECT u.name, COUNT(s.id) AS total\nFROM users u LEFT JOIN submissions s ON u.id = s.user_id\nGROUP BY u.id HAVING COUNT(s.id) > 0;" },
    ],
  },
  {
    id: "big-o",
    title: "Big-O & Data Structures",
    source: "BigO Cheat Sheet (MIT)",
    category: "CS & Data",
    summary: "Time & space complexity for arrays, trees, graphs, and sorting.",
    url: "https://www.bigocheatsheet.com/",
    snippets: [
      { label: "Common Complexities", code: "Binary Search: O(log n) | Hash Lookup: O(1) avg\nMerge/QuickSort: O(n log n) | BFS/DFS: O(V + E)" },
    ],
  },
  {
    id: "git",
    title: "Git & GitHub",
    source: "QuickRef.me (MIT)",
    category: "Tools & DevOps",
    summary: "Branching, rebasing, stashing, cherry-pick, and undo commands.",
    url: "https://quickref.me/git",
    snippets: [
      { label: "Daily Workflow", code: "git checkout -b feat/login\ngit add -p && git commit -m \"Add login\"\ngit pull --rebase origin main && git push -u origin feat/login" },
    ],
  },
  {
    id: "linux",
    title: "Linux & Bash",
    source: "QuickRef.me (MIT)",
    category: "Tools & DevOps",
    summary: "File permissions, grep, awk, pipes, processes, and SSH.",
    url: "https://quickref.me/bash",
    snippets: [
      { label: "Search & Process Check", code: "rg -n \"pattern\" src/\nps aux | grep node\nchmod +x script.sh" },
    ],
  },
  {
    id: "docker",
    title: "Docker",
    source: "QuickRef.me (MIT)",
    category: "Tools & DevOps",
    summary: "Containers, images, Dockerfile, volumes, and docker-compose.",
    url: "https://quickref.me/docker",
    snippets: [
      { label: "Build & Run", code: "docker build -t app:latest .\ndocker run -p 3000:3000 --rm app:latest" },
    ],
  },
  {
    id: "system-design-primer",
    title: "System Design Primer",
    source: "donnemartin (GitHub)",
    category: "System Design & Prep",
    summary: "Scalability, caching, databases, load balancing, and interview case studies.",
    url: "https://github.com/donnemartin/system-design-primer",
    snippets: [
      { label: "Core Checklist", code: "1. Clarify QPS & storage | 2. Load Balancer + CDN\n3. Cache (Redis) + Read Replicas | 4. Sharding & Message Queue" },
    ],
  },
  {
    id: "developer-roadmap",
    title: "Developer Roadmaps (roadmap.sh)",
    source: "kamranahmedse (MIT)",
    category: "System Design & Prep",
    summary: "Interactive roadmaps for Backend, Frontend, Full Stack, DevOps & System Design.",
    url: "https://roadmap.sh",
    snippets: [
      { label: "Backend Track Order", code: "HTTP & DNS -> Language + DB (Postgres) -> Auth (JWT/OAuth)\n-> Caching (Redis) -> Docker -> CI/CD" },
    ],
  },
  {
    id: "tech-interview-handbook",
    title: "Tech Interview Handbook",
    source: "yangshun (MIT)",
    category: "System Design & Prep",
    summary: "Resumes, behavioral rounds, and practical frontend/backend interview prep.",
    url: "https://github.com/yangshun/tech-interview-handbook",
    snippets: [
      { label: "STAR Behavioral Answer", code: "Situation -> Task -> Action (your exact contribution) -> Result (quantified metric)" },
    ],
  },
  {
    id: "karan-system-design",
    title: "Distributed Systems & Design",
    source: "karanpratapsingh (GitHub)",
    category: "System Design & Prep",
    summary: "Modern guide to distributed systems, APIs, and architecture patterns.",
    url: "https://github.com/karanpratapsingh/system-design",
    snippets: [
      { label: "CAP & Consistency", code: "CAP Theorem: Partition Tolerance (P) is mandatory -> choose CP (consistency) or AP (availability)" },
    ],
  },
];

export default function CheatSheetsPage() {
  const [category, setCategory] = useState<Category>("All");
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CheatSheet | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHEAT_SHEETS.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const visibleSheets = isAuthenticated
    ? filtered
    : filtered.slice(0, GUEST_SHEET_LIMIT);
  const hiddenCount = Math.max(0, filtered.length - visibleSheets.length);

  const copySnippet = (idx: number, code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          <span className="text-foreground">Cheat Sheets</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Open-Source Cheat Sheets
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
              Click any card to view and copy quick syntax right inside CampusHive,
              or open the full open-source reference.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <BookOpen className="h-3.5 w-3.5" />
            100% Free &amp; Open Source
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                category === cat
                  ? "bg-foreground text-background"
                  : "border border-line bg-surface text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter cheat sheets..."
            className="w-full rounded-full border border-line bg-surface py-1.5 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleSheets.map((item) => {
          const thumb = EXTRA_THUMBNAILS[item.id];
          return (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelected(item)}
            className="card-surface group flex flex-col justify-between overflow-hidden rounded-2xl p-5 text-left cursor-pointer"
          >
            {thumb && (
              <div className="-mx-5 -mt-5 mb-4 h-24 overflow-hidden border-b border-line bg-surface-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumb}
                  alt={item.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
            )}
            <div className="space-y-2 w-full">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-semibold text-foreground group-hover:text-brand-text">
                  {item.title}
                </h2>
                <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-brand-text">
                  Quick View
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {item.summary}
              </p>
            </div>

            <div className="mt-4 flex w-full items-center justify-between border-t border-line/60 pt-3 text-[11px] text-muted-foreground">
              <span>{item.category}</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">
                {item.source}
              </span>
            </div>
          </button>
          );
        })}
      </div>

      {!isAuthenticated && hiddenCount > 0 && (
        <UnlockMoreCard
          title={`+${hiddenCount} more cheat sheets`}
          description={`Previewing ${GUEST_SHEET_LIMIT} cheat sheets. Sign in with Google to unlock all ${CHEAT_SHEETS.length}+ quick references, SQL, React, Git, Docker, and System Design sheets.`}
          nextPath="/cheatsheets"
        />
      )}

      {selected &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => setSelected(null)}
          >
          <div
            className="animate-pop-in w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl sm:rounded-3xl border border-line bg-surface p-4 sm:p-6 shadow-[var(--shadow-lift)] space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-brand-text">{selected.category}</div>
                <h2 className="mt-1 text-xl font-semibold text-foreground">{selected.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{selected.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close quick view"
                className="rounded-full border border-line bg-surface-2 p-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
              {selected.snippets.map((snip, idx) => (
                <div key={snip.label} className="rounded-2xl border border-line bg-surface-2 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">{snip.label}</span>
                    <button
                      type="button"
                      onClick={() => copySnippet(idx, snip.code)}
                      className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-foreground/90">
                    <code>{snip.code}</code>
                  </pre>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-line pt-4">
              <span className="font-mono text-xs text-muted-foreground">{selected.source}</span>
              <a
                href={selected.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground hover:opacity-95"
              >
                <span>Open Full Cheat Sheet</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}
