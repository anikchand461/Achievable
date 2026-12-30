"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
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

  const savedSlugsRef = useRef<string[]>([]);
  const savedBookmarksRef = useRef<SavedBookmark[]>([]);
  savedSlugsRef.current = savedSlugs;
  savedBookmarksRef.current = savedBookmarks;

  useEffect(() => {
    try {
      const rawSaved =
        localStorage.getItem("campushive-saved") ??
        localStorage.getItem("achievable-saved");
      if (rawSaved) {
        const parsed = JSON.parse(rawSaved);
        setSavedSlugs(parsed);
        savedSlugsRef.current = parsed;
      }
      const rawBookmarks = localStorage.getItem("campushive-saved-bookmarks");
      if (rawBookmarks) {
        const parsed = JSON.parse(rawBookmarks);
        setSavedBookmarks(parsed);
        savedBookmarksRef.current = parsed;
      }
      const rawSubs =
        localStorage.getItem("campushive-submissions") ??
        localStorage.getItem("achievable-submissions");
      if (rawSubs) setSubmissions(JSON.parse(rawSubs));
    } catch {
      // ignore storage errors
    }
  }, []);

  const syncToBackend = useCallback(
    (slugs: string[], bookmarks: SavedBookmark[]) => {
      if (!session?.user) return;
      fetch("/api/saved", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ savedSlugs: slugs, savedBookmarks: bookmarks }),
      }).catch(() => {});
    },
    [session?.user]
  );

  const pullFromBackend = useCallback(async () => {
    if (!session?.user?.email) return;
    try {
      const res = await fetch("/api/saved", {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) return;
      const remote = await res.json();
      if (!remote) return;

      const remoteSlugs: string[] = Array.isArray(remote.savedSlugs)
        ? remote.savedSlugs
        : [];
      const remoteBookmarks: SavedBookmark[] = Array.isArray(
        remote.savedBookmarks
      )
        ? remote.savedBookmarks
        : [];
      const hasRemote = Boolean(remote.updatedAt);

      if (hasRemote) {
        // Cloud is authoritative once initialized so deletions on mobile/web stay deleted.
        savedSlugsRef.current = remoteSlugs;
        savedBookmarksRef.current = remoteBookmarks;
        setSavedSlugs(remoteSlugs);
        setSavedBookmarks(remoteBookmarks);
        try {
          localStorage.setItem("campushive-saved", JSON.stringify(remoteSlugs));
          localStorage.setItem(
            "campushive-saved-bookmarks",
            JSON.stringify(remoteBookmarks)
          );
        } catch {
          // ignore
        }
        return;
      }

      // Brand-new cloud account: upload any pre-existing local bookmarks once.
      const localSlugs = savedSlugsRef.current;
      const localBookmarks = savedBookmarksRef.current;
      if (localSlugs.length > 0 || localBookmarks.length > 0) {
        syncToBackend(localSlugs, localBookmarks);
      }
    } catch {
      // ignore transient network errors
    }
  }, [session?.user?.email, syncToBackend]);

  useEffect(() => {
    if (!session?.user?.email) return;
    void pullFromBackend();

    const onFocus = () => void pullFromBackend();
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void pullFromBackend();
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [session?.user?.email, pullFromBackend]);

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
    const prev = savedSlugsRef.current;
    const next = prev.includes(slug)
      ? prev.filter((s) => s !== slug)
      : [slug, ...prev];
    savedSlugsRef.current = next;
    setSavedSlugs(next);
    try {
      localStorage.setItem("campushive-saved", JSON.stringify(next));
    } catch {
      // ignore
    }
    syncToBackend(next, savedBookmarksRef.current);
  };

  const toggleBookmark = (item: SavedBookmark) => {
    if (!requireAuthOrRedirect()) return;
    const prev = savedBookmarksRef.current;
    const exists = prev.some((b) => b.key === item.key);
    const next = exists
      ? prev.filter((b) => b.key !== item.key)
      : [item, ...prev];
    savedBookmarksRef.current = next;
    setSavedBookmarks(next);
    try {
      localStorage.setItem("campushive-saved-bookmarks", JSON.stringify(next));
    } catch {
      // ignore
    }
    syncToBackend(savedSlugsRef.current, next);
  };

  const clearSaved = () => {
    savedSlugsRef.current = [];
    savedBookmarksRef.current = [];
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
