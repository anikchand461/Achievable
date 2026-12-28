"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

type HiddenItemType = "resource" | "pyq";

interface HiddenItemsContextValue {
  hiddenResourceSlugs: Set<string>;
  hiddenPyqIds: Set<string>;
  hideItem: (type: HiddenItemType, id: string) => Promise<boolean>;
  restoreItem: (type: HiddenItemType, id: string) => Promise<boolean>;
}

const HiddenItemsContext = createContext<HiddenItemsContextValue>({
  hiddenResourceSlugs: new Set(),
  hiddenPyqIds: new Set(),
  hideItem: async () => false,
  restoreItem: async () => false,
});

export function HiddenItemsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [hiddenResourceSlugs, setHiddenResourceSlugs] = useState<Set<string>>(
    () => new Set()
  );
  const [hiddenPyqIds, setHiddenPyqIds] = useState<Set<string>>(
    () => new Set()
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/hidden")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.resourceSlugs)) {
          setHiddenResourceSlugs(new Set(data.resourceSlugs));
        }
        if (Array.isArray(data.pyqIds)) {
          setHiddenPyqIds(new Set(data.pyqIds));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const hideItem = useCallback(async (type: HiddenItemType, id: string) => {
    const res = await fetch("/api/hidden", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, id }),
    });
    if (!res.ok) return false;
    if (type === "resource") {
      setHiddenResourceSlugs((prev) => new Set(prev).add(id));
    } else {
      setHiddenPyqIds((prev) => new Set(prev).add(id));
    }
    return true;
  }, []);

  const restoreItem = useCallback(async (type: HiddenItemType, id: string) => {
    const res = await fetch(
      `/api/hidden?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) return false;
    if (type === "resource") {
      setHiddenResourceSlugs((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } else {
      setHiddenPyqIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
    return true;
  }, []);

  return (
    <HiddenItemsContext.Provider
      value={{ hiddenResourceSlugs, hiddenPyqIds, hideItem, restoreItem }}
    >
      {children}
    </HiddenItemsContext.Provider>
  );
}

export function useHiddenItems() {
  return useContext(HiddenItemsContext);
}
