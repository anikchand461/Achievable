"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Library, Search, X } from "lucide-react";
import extraThumbnails from "@/data/extra-thumbnails.json";
import { ContributorResourcesSection } from "@/components/ContributorResourcesSection";

const EXTRA_THUMBNAILS = extraThumbnails as Record<string, string | undefined>;

interface LibraryBook {
  id: string;
  title: string;
  authors: string;
  year: string;
  source: string;
  coverUrl: string;
  readUrl: string;
  embedUrl: string;
  subjects: string[];
}

const TOPICS = [
  "Algorithms",
  "Operating Systems",
  "Database Systems",
  "Computer Networks",
  "Machine Learning",
  "Digital Electronics",
  "Engineering Mathematics",
];

const OFFICIAL_PORTALS: LibraryBook[] = [
  {
    id: "iit-virtual-labs",
    title: "Virtual Labs — Interactive Engineering Lab Manuals & Simulators",
    authors: "Ministry of Education & IITs (GoI)",
    year: "Official",
    source: "Virtual Labs",
    coverUrl: "",
    readUrl: "https://www.vlab.co.in/",
    embedUrl: "https://www.vlab.co.in/",
    subjects: ["CSE", "ECE", "EE", "Mechanical", "Civil"],
  },
];

const FREE_SIMULATORS: LibraryBook[] = [
  {
    id: "falstad-circuit",
    title: "Falstad Circuit Simulator",
    authors: "Analog & Digital Logic Lab",
    year: "Free",
    source: "Simulator",
    coverUrl: "",
    readUrl: "https://www.falstad.com/circuit/circuitjs.html",
    embedUrl: "https://www.falstad.com/circuit/circuitjs.html",
    subjects: ["ECE", "EE", "Circuits"],
  },
  {
    id: "desmos-calc",
    title: "Desmos Graphing Calculator",
    authors: "2D/3D Engineering Math & Calculus",
    year: "Free",
    source: "Math Lab",
    coverUrl: "",
    readUrl: "https://www.desmos.com/calculator",
    embedUrl: "https://www.desmos.com/calculator",
    subjects: ["Calculus", "Graphs"],
  },
  {
    id: "excalidraw-board",
    title: "Excalidraw Architecture Board",
    authors: "Open-Source System Design & Diagrams",
    year: "Free",
    source: "Whiteboard",
    coverUrl: "",
    readUrl: "https://excalidraw.com/",
    embedUrl: "https://excalidraw.com/",
    subjects: ["Diagrams", "System Design"],
  },
  {
    id: "wokwi-iot",
    title: "Wokwi Arduino & ESP32 Lab",
    authors: "Embedded Systems & IoT Simulator",
    year: "Free",
    source: "IoT Lab",
    coverUrl: "",
    readUrl: "https://wokwi.com/",
    embedUrl: "https://wokwi.com/",
    subjects: ["Embedded", "IoT", "C++"],
  },
  {
    id: "python-tutor",
    title: "Python Tutor Code Visualizer",
    authors: "Step-by-step C, C++, Java & Python Memory",
    year: "Free",
    source: "Visualizer",
    coverUrl: "",
    readUrl: "https://pythontutor.com/visualize.html#mode=edit",
    embedUrl: "https://pythontutor.com/visualize.html#mode=edit",
    subjects: ["DSA", "Pointers", "Debug"],
  },
  {
    id: "godbolt-compiler",
    title: "Compiler Explorer (Godbolt)",
    authors: "Inspect C, C++, Rust & Go assembly output",
    year: "Free",
    source: "Systems Lab",
    coverUrl: "",
    readUrl: "https://godbolt.org/",
    embedUrl: "https://godbolt.org/",
    subjects: ["Compilers", "C++", "Systems"],
  },
  {
    id: "webvm-linux",
    title: "WebVM — In-Browser Linux",
    authors: "Full Linux VM (Bash, Python, GCC) in WebAssembly",
    year: "Free",
    source: "Linux VM",
    coverUrl: "",
    readUrl: "https://webvm.io/",
    embedUrl: "https://webvm.io/",
    subjects: ["Linux", "OS", "Terminal"],
  },
  {
    id: "tf-playground",
    title: "TensorFlow Playground",
    authors: "Interactive Neural Network & AI visualizer",
    year: "Free",
    source: "AI Lab",
    coverUrl: "",
    readUrl: "https://playground.tensorflow.org/",
    embedUrl: "https://playground.tensorflow.org/",
    subjects: ["AI", "Deep Learning", "ML"],
  },
  {
    id: "nandgame-cpu",
    title: "NandGame — Build a CPU",
    authors: "Build ALU, RAM & CPU from NAND logic gates",
    year: "Free",
    source: "Hardware Lab",
    coverUrl: "",
    readUrl: "https://nandgame.com/",
    embedUrl: "https://nandgame.com/",
    subjects: ["COA", "Digital Logic"],
  },
  {
    id: "learn-git-branching",
    title: "Learn Git Branching",
    authors: "Visual interactive Git, rebase & branch sandbox",
    year: "Free",
    source: "Git Lab",
    coverUrl: "",
    readUrl: "https://learngitbranching.js.org/",
    embedUrl: "https://learngitbranching.js.org/",
    subjects: ["Git", "Workflow"],
  },
  {
    id: "sqlime-playground",
    title: "SQLime — In-Browser SQLite",
    authors: "Run SQL queries & schemas via WebAssembly",
    year: "Free",
    source: "SQL Lab",
    coverUrl: "",
    readUrl: "https://sqlime.org/",
    embedUrl: "https://sqlime.org/",
    subjects: ["SQL", "DBMS"],
  },
  {
    id: "cyberchef-crypto",
    title: "CyberChef Security Toolkit",
    authors: "Cryptography, Hashing, Base64 & JWT decoder",
    year: "Free",
    source: "Security",
    coverUrl: "",
    readUrl: "https://gchq.github.io/CyberChef/",
    embedUrl: "https://gchq.github.io/CyberChef/",
    subjects: ["Crypto", "Security"],
  },
  {
    id: "mermaid-live",
    title: "Mermaid Live Diagrams",
    authors: "Flowcharts, Sequence & ER-Diagrams from text",
    year: "Free",
    source: "Diagrams",
    coverUrl: "",
    readUrl: "https://mermaid.live/",
    embedUrl: "https://mermaid.live/",
    subjects: ["Architecture", "UML"],
  },
  {
    id: "transform-tools",
    title: "Transform.tools Converter",
    authors: "JSON to TypeScript, SQL, GraphQL & Tailwind",
    year: "Free",
    source: "Converter",
    coverUrl: "",
    readUrl: "https://transform.tools/",
    embedUrl: "https://transform.tools/",
    subjects: ["JSON", "TypeScript"],
  },
  {
    id: "flexbox-froggy",
    title: "Flexbox Froggy",
    authors: "Interactive CSS Flexbox game",
    year: "Free",
    source: "CSS Lab",
    coverUrl: "",
    readUrl: "https://flexboxfroggy.com/",
    embedUrl: "https://flexboxfroggy.com/",
    subjects: ["CSS", "Frontend"],
  },
  {
    id: "css-grid-garden",
    title: "CSS Grid Garden",
    authors: "Interactive CSS Grid layout game",
    year: "Free",
    source: "CSS Lab",
    coverUrl: "",
    readUrl: "https://cssgridgarden.com/",
    embedUrl: "https://cssgridgarden.com/",
    subjects: ["CSS", "Frontend"],
  },
];

function fuzzyMatchScore(text: string, query: string): number {
  const t = text.toLowerCase();
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  if (t.includes(q)) return 10;
  // Subsequence fuzzy score for typo tolerance
  let qi = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) qi++;
  }
  return qi === q.length ? 5 : 0;
}

export default function LibraryPage() {
  const [topic, setTopic] = useState("Algorithms");
  const [searchInput, setSearchInput] = useState("Algorithms");
  const [filterText, setFilterText] = useState("");
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState("");
  const [activeBook, setActiveBook] = useState<LibraryBook | null>(null);

  const loadBooks = async (q: string) => {
    const clean = q.trim();
    if (clean.length < 2) return;
    setLoading(true);
    setErrMsg("");
    try {
      const res = await fetch(`/api/library?q=${encodeURIComponent(clean)}`);
      const data = await res.json();
      setBooks(Array.isArray(data.books) ? data.books : []);
      if (data.error) setErrMsg(data.error);
    } catch {
      setErrMsg("Could not load books right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBooks("Algorithms");
  }, []);

  const displayedBooks = useMemo(() => {
    const q = filterText.trim();
    if (!q) return books;
    return books
      .map((b) => ({
        book: b,
        score:
          fuzzyMatchScore(b.title, q) * 2 +
          fuzzyMatchScore(b.authors, q) +
          fuzzyMatchScore(b.subjects.join(" "), q),
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.book);
  }, [books, filterText]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setTopic("");
    setFilterText("");
    loadBooks(searchInput);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          <span className="text-foreground">Engineering Library</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Open-Access Engineering Library
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
              Search and read free, legal open-access engineering textbooks from
              DOAB and Open Library right inside CampusHive.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <Library className="h-3.5 w-3.5" />
            DOAB + Open Library
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {OFFICIAL_PORTALS.map((portal) => (
          <button
            key={portal.id}
            type="button"
            onClick={() => setActiveBook(portal)}
            className="group flex w-full min-w-0 items-center justify-between gap-3 overflow-hidden rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-4 text-left hover:border-indigo-500/50 hover:bg-indigo-500/10 transition-colors cursor-pointer sm:gap-4"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-[11px] font-semibold text-brand-text">
                {portal.source} · {portal.year}
              </div>
              <div className="truncate text-sm font-semibold text-foreground">
                {portal.title}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                {portal.authors}
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-primary px-3 py-1.5 text-[11px] font-medium text-primary-foreground">
              Open Inside App
            </span>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            Free Engineering Simulators &amp; Interactive Labs
          </h2>
          <span className="shrink-0 text-xs text-muted-foreground">Opens inside CampusHive</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FREE_SIMULATORS.map((sim) => {
            const simThumb = EXTRA_THUMBNAILS[sim.id];
            return (
              <button
                key={sim.id}
                type="button"
                onClick={() => setActiveBook(sim)}
                className="flex w-full min-w-0 items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3 text-left hover:border-emerald-500/40 hover:bg-surface-2 transition-colors cursor-pointer"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {simThumb && (
                    <img
                      src={simThumb}
                      alt={sim.title}
                      loading="lazy"
                      className="h-12 w-16 shrink-0 rounded-xl object-cover bg-surface-2"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-foreground">
                      {sim.title}
                    </div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      {sim.authors}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                  {sim.source}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4">
        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search any engineering book or subject (e.g. Data Structures, Signals, Thermodynamics)..."
              className="w-full rounded-full border border-line bg-surface py-2.5 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-95 cursor-pointer"
          >
            Search Library
          </button>
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Fuzzy filter results..."
            className="w-full sm:w-52 rounded-full border border-line bg-surface-2 px-4 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-indigo-500 focus:outline-none"
          />
        </form>

        <div className="flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTopic(t);
                setSearchInput(t);
                setFilterText("");
                loadBooks(t);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                topic === t
                  ? "bg-foreground text-background"
                  : "border border-line bg-surface text-muted-foreground hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {errMsg && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-500">
          {errMsg}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-line bg-surface"
            />
          ))}
        </div>
      ) : displayedBooks.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-muted-foreground">
          No open-access books matched that query. Try another engineering subject.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayedBooks.map((book) => {
            const cover = book.coverUrl || EXTRA_THUMBNAILS[book.id];
            return (
            <button
              key={book.id}
              type="button"
              onClick={() => setActiveBook(book)}
              className="group flex w-full min-w-0 gap-4 rounded-2xl border border-line bg-surface p-4 text-left transition-all hover:border-indigo-500/40 hover:bg-surface-2 cursor-pointer"
            >
              {cover ? (
                <img
                  src={cover}
                  alt={book.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-28 w-20 shrink-0 rounded-lg object-cover bg-surface-2"
                />
              ) : (
                <div className="flex h-28 w-20 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-2 text-brand-text">
                  <BookOpen className="h-6 w-6" />
                </div>
              )}

              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div className="space-y-1">
                  <h2 className="line-clamp-2 text-sm font-semibold text-foreground group-hover:text-brand-text">
                    {book.title}
                  </h2>
                  <p className="truncate text-xs text-muted-foreground">
                    {book.authors}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 text-[11px]">
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-600 dark:text-emerald-400">
                    {book.source}
                  </span>
                  {book.year && (
                    <span className="font-mono text-muted-foreground">{book.year}</span>
                  )}
                </div>
              </div>
            </button>
            );
          })}
        </div>
      )}

      <ContributorResourcesSection onSelectBook={setActiveBook} />

      {activeBook &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setActiveBook(null)}
          >
          <div
            className="animate-pop-in flex h-[90dvh] sm:h-[85vh] w-full max-w-4xl flex-col rounded-2xl sm:rounded-3xl border border-line bg-surface p-3.5 sm:p-5 shadow-[var(--shadow-lift)] space-y-3 sm:space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-medium text-emerald-500">
                  {activeBook.source} {activeBook.year ? `· ${activeBook.year}` : ""}
                </div>
                <h2 className="truncate text-lg font-semibold text-foreground">
                  {activeBook.title}
                </h2>
                <p className="truncate text-xs text-muted-foreground">
                  {activeBook.authors}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={activeBook.readUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground"
                >
                  <span>Open Full Book</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setActiveBook(null)}
                  aria-label="Close reader"
                  className="rounded-full border border-line bg-surface-2 p-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {activeBook.embedUrl ? (
              <iframe
                src={activeBook.embedUrl}
                title={activeBook.title}
                className="w-full flex-1 rounded-2xl border border-line bg-black"
              />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface-2 p-6 text-center">
                <BookOpen className="h-8 w-8 text-brand-text" />
                <p className="max-w-md text-sm text-muted-foreground">
                  This open-access book opens directly on {activeBook.source}. Click
                  &ldquo;Open Full Book&rdquo; above to read or download.
                </p>
              </div>
            )}
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}
