"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useSession } from "./AuthProvider";

export interface UserSubmission {
  id: string;
  title: string;
  url: string;
  shelf: string;
  type: string;
  pricing: string;
  note: string;
  createdAt: string;
}

export interface SavedBookmark {
  key: string;
  kind: "pyq" | "hackathon";
  title: string;
  subtitle: string;
  url: string;
  meta?: string;
}

interface SavedContextValue {
  savedSlugs: string[];
  isSaved: (slug: string) => boolean;
  toggleSave: (slug: string) => void;
  savedBookmarks: SavedBookmark[];
  isBookmarked: (key: string) => boolean;
  toggleBookmark: (item: SavedBookmark) => void;
  clearSaved: () => void;
  submissions: UserSubmission[];
  addSubmission: (item: Omit<UserSubmission, "id" | "createdAt">) => void;
}

const SavedContext = createContext<SavedContextValue>({
  savedSlugs: [],
  isSaved: () => false,
  toggleSave: () => {},
  savedBookmarks: [],
  isBookmarked: () => false,
  toggleBookmark: () => {},
  clearSaved: () => {},
  submissions: [],
  addSubmission: () => {},
});

export function SavedProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
  const [savedBookmarks, setSavedBookmarks] = useState<SavedBookmark[]>([]);
  const [submissions, setSubmissions] = useState<UserSubmission[]>([]);

  useEffect(() => {
    try {
      const rawSaved =
        localStorage.getItem("campushive-saved") ??
        localStorage.getItem("achievable-saved");
      if (rawSaved) setSavedSlugs(JSON.parse(rawSaved));
      const rawBookmarks = localStorage.getItem("campushive-saved-bookmarks");
      if (rawBookmarks) setSavedBookmarks(JSON.parse(rawBookmarks));
      const rawSubs =
        localStorage.getItem("campushive-submissions") ??
        localStorage.getItem("achievable-submissions");
      if (rawSubs) setSubmissions(JSON.parse(rawSubs));
    } catch {
      // ignore storage errors
    }
  }, []);

  const syncToBackend = (slugs: string[], bookmarks: SavedBookmark[]) => {
    if (!session?.user) return;
    fetch("/api/saved", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ savedSlugs: slugs, savedBookmarks: bookmarks }),
    }).catch(() => {});
  };

  useEffect(() => {
    if (!session?.user?.email) return;
    let active = true;
    fetch("/api/saved", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((remote) => {
        if (!active || !remote) return;
        const remoteSlugs: string[] = Array.isArray(remote.savedSlugs)
          ? remote.savedSlugs
          : [];
        const remoteBookmarks: SavedBookmark[] = Array.isArray(
          remote.savedBookmarks
        )
          ? remote.savedBookmarks
          : [];

        let localSlugs: string[] = [];
        let localBookmarks: SavedBookmark[] = [];
        try {
          const rs =
            localStorage.getItem("campushive-saved") ??
            localStorage.getItem("achievable-saved");
          if (rs) localSlugs = JSON.parse(rs);
          const rb = localStorage.getItem("campushive-saved-bookmarks");
          if (rb) localBookmarks = JSON.parse(rb);
        } catch {
          // ignore
        }

        const mergedSlugs = Array.from(new Set([...remoteSlugs, ...localSlugs]));
        const seenKeys = new Set<string>();
        const mergedBookmarks: SavedBookmark[] = [];
        for (const b of [...remoteBookmarks, ...localBookmarks]) {
          if (b?.key && !seenKeys.has(b.key)) {
            seenKeys.add(b.key);
            mergedBookmarks.push(b);
          }
        }

        setSavedSlugs(mergedSlugs);
        setSavedBookmarks(mergedBookmarks);
        try {
          localStorage.setItem("campushive-saved", JSON.stringify(mergedSlugs));
          localStorage.setItem(
            "campushive-saved-bookmarks",
            JSON.stringify(mergedBookmarks)
          );
        } catch {
          // ignore
        }

        if (
          mergedSlugs.length > remoteSlugs.length ||
          mergedBookmarks.length > remoteBookmarks.length
        ) {
          fetch("/api/saved", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              savedSlugs: mergedSlugs,
              savedBookmarks: mergedBookmarks,
            }),
          }).catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [session?.user?.email]);

  const requireAuthOrRedirect = () => {
    if (session?.user) return true;
    const nextPath = `${window.location.pathname}${window.location.search}`;
    const loginUrl = new URL("/login", window.location.origin);
    if (nextPath && nextPath !== "/login") {
      loginUrl.searchParams.set("next", nextPath);
    }
    window.location.assign(loginUrl.toString());
    return false;
  };

  const toggleSave = (slug: string) => {
    if (!requireAuthOrRedirect()) return;
    setSavedSlugs((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev];
      try {
        localStorage.setItem("campushive-saved", JSON.stringify(next));
      } catch {
        // ignore
      }
      syncToBackend(next, savedBookmarks);
      return next;
    });
  };

  const toggleBookmark = (item: SavedBookmark) => {
    if (!requireAuthOrRedirect()) return;
    setSavedBookmarks((prev) => {
      const exists = prev.some((b) => b.key === item.key);
      const next = exists ? prev.filter((b) => b.key !== item.key) : [item, ...prev];
      try {
        localStorage.setItem("campushive-saved-bookmarks", JSON.stringify(next));
      } catch {
        // ignore
      }
      syncToBackend(savedSlugs, next);
      return next;
    });
  };

  const clearSaved = () => {
    setSavedSlugs([]);
    setSavedBookmarks([]);
    try {
      localStorage.removeItem("campushive-saved");
      localStorage.removeItem("achievable-saved");
      localStorage.removeItem("campushive-saved-bookmarks");
    } catch {
      // ignore
    }
    syncToBackend([], []);
  };

  const addSubmission = (item: Omit<UserSubmission, "id" | "createdAt">) => {
    const entry: UserSubmission = {
      ...item,
      id: `${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setSubmissions((prev) => {
      const next = [entry, ...prev];
      try {
        localStorage.setItem("campushive-submissions", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <SavedContext.Provider
      value={{
        savedSlugs,
        isSaved: (slug) => savedSlugs.includes(slug),
        toggleSave,
        savedBookmarks,
        isBookmarked: (key) => savedBookmarks.some((b) => b.key === key),
        toggleBookmark,
        clearSaved,
        submissions,
        addSubmission,
      }}
    >
      {children}
    </SavedContext.Provider>
  );
}

export function useSaved() {
  return useContext(SavedContext);
}
