"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, BookOpen, FileText, Search, Users } from "lucide-react";
import {
  CONTRIBUTOR_BOOKS,
  CONTRIBUTOR_CATEGORIES,
  ContributorBookItem,
  ContributorCategoryId,
} from "@/data/contributor-resources";

export interface SelectedContributorBook {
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

export function ContributorResourcesSection({
  onSelectBook,
}: {
  onSelectBook: (book: SelectedContributorBook) => void;
}) {
  const [selectedCategory, setSelectedCategory] = useState<ContributorCategoryId | "all">(
    "Data_Science"
  );
  const [filterText, setFilterText] = useState("");

  const countsByCategory = useMemo(() => {
    const counts: Record<string, number> = { all: CONTRIBUTOR_BOOKS.length };
    for (const book of CONTRIBUTOR_BOOKS) {
      counts[book.category] = (counts[book.category] ?? 0) + 1;
    }
    return counts;
  }, []);

  const visibleSections = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const cats =
      selectedCategory === "all" || q.length > 0
        ? CONTRIBUTOR_CATEGORIES
        : CONTRIBUTOR_CATEGORIES.filter((c) => c.id === selectedCategory);

    return cats
      .map((cat) => {
        const books = CONTRIBUTOR_BOOKS.filter((b) => {
          if (b.category !== cat.id) return false;
          if (!q) return true;
          return (
            b.title.toLowerCase().includes(q) ||
            b.filename.toLowerCase().includes(q) ||
            cat.label.toLowerCase().includes(q)
          );
        });
        return { category: cat, books };
      })
      .filter((section) => section.books.length > 0);
  }, [selectedCategory, filterText]);

  const openBook = (book: ContributorBookItem, categoryLabel: string) => {
    onSelectBook({
      id: book.id,
      title: book.title,
      authors: `Contributed by ${book.contributor} · ${categoryLabel}`,
      year: "PDF",
      source: "Contributor Resource",
      coverUrl: "",
      readUrl: book.rawUrl,
      embedUrl: book.embedUrl,
      subjects: [categoryLabel, book.contributor],
    });
  };

  return (
    <section className="space-y-5 pt-4 border-t border-line">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-text">
            <Users className="h-4 w-4" />
            <span>Community Library</span>
          </div>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
            Contributor Resources
          </h2>
          <p className="text-sm text-muted-foreground">
            Curated engineering books, cheatsheets, and question banks shared by contributors.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Search contributor books..."
            className="h-9 w-full rounded-xl bg-surface pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
          />
        </div>
      </div>

      {/* Responsive Category Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            selectedCategory === "all"
              ? "bg-primary text-primary-foreground"
              : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
          }`}
        >
          All ({countsByCategory.all})
        </button>
        {CONTRIBUTOR_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              selectedCategory === cat.id
                ? "bg-primary text-primary-foreground"
                : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
            }`}
          >
            {cat.label} ({countsByCategory[cat.id] ?? 0})
          </button>
        ))}
      </div>

      {/* Category Sections */}
      {visibleSections.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-muted-foreground">
          No contributor resources matched &ldquo;{filterText}&rdquo;.
        </div>
      ) : (
        <div className="space-y-6">
          {visibleSections.map(({ category, books }) => (
            <div
              key={category.id}
              className="rounded-2xl border border-line bg-surface p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-semibold text-foreground">
                      {category.label}
                    </h3>
                    <span className="inline-flex items-center rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-brand-text">
                      Contributed by {category.contributor}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {category.description}
                  </p>
                </div>

                <a
                  href={category.repoFolderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 self-start sm:self-auto shrink-0 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
                >
                  <span>Source folder ({books.length})</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {books.map((book) => (
                  <div
                    key={book.id}
                    className="group flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-line bg-surface-2/60 p-3.5 transition-colors hover:border-indigo-500/40 hover:bg-surface-2"
                  >
                    <button
                      type="button"
                      onClick={() => openBook(book, category.label)}
                      className="flex items-start gap-3 min-w-0 text-left cursor-pointer"
                    >
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background text-brand-text shadow-[inset_0_0_0_1px_var(--line)]">
                        <BookOpen className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="line-clamp-2 text-sm font-medium text-foreground group-hover:text-brand-text">
                          {book.title}
                        </div>
                        <div className="mt-1 truncate text-[11px] text-muted-foreground">
                          Contributed by {book.contributor}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center justify-between gap-2 border-t border-line/60 pt-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => openBook(book, category.label)}
                        className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline cursor-pointer"
                      >
                        <FileText className="h-3 w-3" />
                        <span>Read PDF</span>
                      </button>
                      <a
                        href={book.rawUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-muted-foreground hover:text-foreground"
                      >
                        <span>Download</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
