"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Search } from "lucide-react";

type Category =
  | "All"
  | "Languages"
  | "Web & Backend"
  | "CS & Data"
  | "Tools & DevOps"
  | "System Design & Prep";

interface CheatSheet {
  id: string;
  title: string;
  source: string;
  category: Exclude<Category, "All">;
  summary: string;
  url: string;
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
  },
  {
    id: "c",
    title: "C Programming",
    source: "QuickRef.me (MIT)",
    category: "Languages",
    summary: "Pointers, memory allocation, structs, strings, and preprocessor.",
    url: "https://quickref.me/c",
  },
  {
    id: "cpp",
    title: "C++ & STL",
    source: "QuickRef.me (MIT)",
    category: "Languages",
    summary: "Vectors, maps, sets, algorithms, templates, and competitive coding.",
    url: "https://quickref.me/cpp",
  },
  {
    id: "java",
    title: "Java",
    source: "QuickRef.me (MIT)",
    category: "Languages",
    summary: "OOP, Collections, Streams, exception handling, and generics.",
    url: "https://quickref.me/java",
  },
  {
    id: "javascript",
    title: "JavaScript (ES6+)",
    source: "QuickRef.me (MIT)",
    category: "Web & Backend",
    summary: "Async/await, promises, array methods, destructuring, and DOM.",
    url: "https://quickref.me/javascript",
  },
  {
    id: "react",
    title: "React",
    source: "DevHints.io (MIT)",
    category: "Web & Backend",
    summary: "Hooks, component patterns, props, effects, and state updates.",
    url: "https://devhints.io/react",
  },
  {
    id: "sql",
    title: "SQL & Joins",
    source: "QuickRef.me (MIT)",
    category: "CS & Data",
    summary: "SELECT, JOINs, GROUP BY, window functions, indexes, and DDL.",
    url: "https://quickref.me/mysql",
  },
  {
    id: "big-o",
    title: "Big-O & Data Structures",
    source: "BigO Cheat Sheet (MIT)",
    category: "CS & Data",
    summary: "Time & space complexity for arrays, trees, graphs, and sorting.",
    url: "https://www.bigocheatsheet.com/",
  },
  {
    id: "git",
    title: "Git & GitHub",
    source: "QuickRef.me (MIT)",
    category: "Tools & DevOps",
    summary: "Branching, rebasing, stashing, cherry-pick, and undo commands.",
    url: "https://quickref.me/git",
  },
  {
    id: "linux",
    title: "Linux & Bash",
    source: "QuickRef.me (MIT)",
    category: "Tools & DevOps",
    summary: "File permissions, grep, awk, pipes, processes, and SSH.",
    url: "https://quickref.me/bash",
  },
  {
    id: "docker",
    title: "Docker",
    source: "QuickRef.me (MIT)",
    category: "Tools & DevOps",
    summary: "Containers, images, Dockerfile, volumes, and docker-compose.",
    url: "https://quickref.me/docker",
  },
  {
    id: "system-design-primer",
    title: "System Design Primer",
    source: "donnemartin (GitHub)",
    category: "System Design & Prep",
    summary: "Scalability, caching, databases, load balancing, and interview case studies.",
    url: "https://github.com/donnemartin/system-design-primer",
  },
  {
    id: "developer-roadmap",
    title: "Developer Roadmaps (roadmap.sh)",
    source: "kamranahmedse (MIT)",
    category: "System Design & Prep",
    summary: "Interactive roadmaps for Backend, Frontend, Full Stack, DevOps & System Design.",
    url: "https://roadmap.sh",
  },
  {
    id: "tech-interview-handbook",
    title: "Tech Interview Handbook",
    source: "yangshun (MIT)",
    category: "System Design & Prep",
    summary: "Resumes, behavioral rounds, and practical frontend/backend interview prep.",
    url: "https://github.com/yangshun/tech-interview-handbook",
  },
  {
    id: "karan-system-design",
    title: "Distributed Systems & Design",
    source: "karanpratapsingh (GitHub)",
    category: "System Design & Prep",
    summary: "Modern guide to distributed systems, APIs, and architecture patterns.",
    url: "https://github.com/karanpratapsingh/system-design",
  },
];

export default function CheatSheetsPage() {
  const [category, setCategory] = useState<Category>("All");
  const [query, setQuery] = useState("");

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
              Free, community-verified quick references for languages, CS
              fundamentals, and developer tools.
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
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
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
        {filtered.map((item) => (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 transition-all hover:border-indigo-500/40 hover:bg-surface-2"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-semibold text-foreground group-hover:text-brand-text">
                  {item.title}
                </h2>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {item.summary}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3 text-[11px] text-muted-foreground">
              <span>{item.category}</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">
                {item.source}
              </span>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
