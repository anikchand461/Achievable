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

interface SavedContextValue {
  savedSlugs: string[];
  isSaved: (slug: string) => boolean;
  toggleSave: (slug: string) => void;
  clearSaved: () => void;
  submissions: UserSubmission[];
  addSubmission: (item: Omit<UserSubmission, "id" | "createdAt">) => void;
}

const SavedContext = createContext<SavedContextValue>({
  savedSlugs: [],
  isSaved: () => false,
  toggleSave: () => {},
  clearSaved: () => {},
  submissions: [],
  addSubmission: () => {},
});

export function SavedProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
  const [submissions, setSubmissions] = useState<UserSubmission[]>([]);

  useEffect(() => {
    try {
      const rawSaved =
        localStorage.getItem("campushive-saved") ??
        localStorage.getItem("achievable-saved");
      if (rawSaved) setSavedSlugs(JSON.parse(rawSaved));
      const rawSubs =
        localStorage.getItem("campushive-submissions") ??
        localStorage.getItem("achievable-submissions");
      if (rawSubs) setSubmissions(JSON.parse(rawSubs));
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleSave = (slug: string) => {
    if (!session?.user) {
      const nextPath = `${window.location.pathname}${window.location.search}`;
      const loginUrl = new URL("/login", window.location.origin);
      if (nextPath && nextPath !== "/login") {
        loginUrl.searchParams.set("next", nextPath);
      }
      window.location.assign(loginUrl.toString());
      return;
    }
    setSavedSlugs((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev];
      try {
        localStorage.setItem("campushive-saved", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const clearSaved = () => {
    setSavedSlugs([]);
    try {
      localStorage.removeItem("campushive-saved");
      localStorage.removeItem("achievable-saved");
    } catch {
      // ignore
    }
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
