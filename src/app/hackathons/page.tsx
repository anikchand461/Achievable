"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

function getUrlHackathonId(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("id")?.trim() || null;
}
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  CalendarClock,
  Check,
  ChevronDown,
  Layers,
  MapPin,
  RefreshCw,
  X,
} from "lucide-react";
import { useSaved } from "@/components/SavedProvider";
import { ShareIconButton } from "@/components/ShareButton";
import {
  HACKATHONS,
  Hackathon,
  HackathonMode,
  Region,
  getHackathonMode,
  getHackathonStatus,
} from "@/data/events";
import hackathonThumbnails from "@/data/hackathon-thumbnails.json";

const HACKATHON_THUMBNAILS = hackathonThumbnails as Record<string, string | undefined>;

function getHackathonThumb(hack: Hackathon): string | undefined {
  if (HACKATHON_THUMBNAILS[hack.id]) return HACKATHON_THUMBNAILS[hack.id];
  if (hack.thumbnailUrl) return hack.thumbnailUrl;
  const org = `${hack.organizer} ${hack.url}`.toLowerCase();
  if (org.includes("devfolio")) return HACKATHON_THUMBNAILS["platform-devfolio"];
  if (org.includes("devpost")) return HACKATHON_THUMBNAILS["platform-devpost"];
  if (org.includes("unstop")) return HACKATHON_THUMBNAILS["platform-unstop"];
  return HACKATHON_THUMBNAILS["platform-devfolio"];
}

const REGIONS: Array<Exclude<Region, "Online"> | "Everywhere"> = [
  "Everywhere",
  "India",
  "USA",
  "Canada",
  "Europe",
  "Asia-Pacific",
];

const PLATFORMS = [
  { id: "devfolio", label: "Devfolio" },
  { id: "unstop", label: "Unstop" },
  { id: "mlh", label: "MLH" },
  { id: "devpost", label: "Devpost" },
  { id: "hackerearth", label: "HackerEarth" },
  { id: "official", label: "Campus & Official" },
] as const;

type PlatformId = (typeof PLATFORMS)[number]["id"];

function getHackathonPlatform(hack: Hackathon): PlatformId {
  const id = hack.id.toLowerCase();
  const hay = `${hack.organizer} ${hack.url} ${hack.tags.join(" ")}`.toLowerCase();
  if (id.startsWith("df-") || hay.includes("devfolio")) return "devfolio";
  if (id.startsWith("us-") || hay.includes("unstop")) return "unstop";
  if (id.startsWith("mlh-") || hay.includes("mlh.com") || hay.includes("mlh")) return "mlh";
  if (id.startsWith("dp-") || hay.includes("devpost")) return "devpost";
  if (id.startsWith("he-") || hay.includes("hackerearth")) return "hackerearth";
  return "official";
}

interface LocationOption {
  id: string;
  label: string;
  group: "West Bengal" | "India";
  keywords: string[];
}

const LOCATION_OPTIONS: LocationOption[] = [
  // West Bengal famous locations
  { id: "kolkata", label: "Kolkata", group: "West Bengal", keywords: ["kolkata", "salt lake", "new town", "jadavpur", "rajarhat", "bidhannagar", "sector v", "calcutta"] },
  { id: "haldia", label: "Haldia", group: "West Bengal", keywords: ["haldia"] },
  { id: "durgapur", label: "Durgapur", group: "West Bengal", keywords: ["durgapur"] },
  { id: "kharagpur", label: "Kharagpur", group: "West Bengal", keywords: ["kharagpur", "kgp"] },
  { id: "siliguri", label: "Siliguri", group: "West Bengal", keywords: ["siliguri"] },
  { id: "howrah", label: "Howrah", group: "West Bengal", keywords: ["howrah", "shibpur"] },
  { id: "kalyani", label: "Kalyani", group: "West Bengal", keywords: ["kalyani"] },
  { id: "asansol", label: "Asansol", group: "West Bengal", keywords: ["asansol"] },
  { id: "west-bengal", label: "All West Bengal", group: "West Bengal", keywords: ["west bengal", "kolkata", "haldia", "durgapur", "kharagpur", "siliguri", "howrah", "kalyani", "asansol"] },
  // Major Indian tech & campus cities
  { id: "bengaluru", label: "Bengaluru", group: "India", keywords: ["bengaluru", "bangalore"] },
  { id: "delhi-ncr", label: "Delhi / NCR", group: "India", keywords: ["delhi", "noida", "gurgaon", "gurugram", "ghaziabad", "faridabad"] },
  { id: "mumbai", label: "Mumbai", group: "India", keywords: ["mumbai", "navi mumbai", "thane"] },
  { id: "pune", label: "Pune", group: "India", keywords: ["pune"] },
  { id: "hyderabad", label: "Hyderabad", group: "India", keywords: ["hyderabad"] },
  { id: "chennai", label: "Chennai", group: "India", keywords: ["chennai"] },
  { id: "roorkee", label: "Roorkee", group: "India", keywords: ["roorkee"] },
  { id: "thrissur", label: "Thrissur", group: "India", keywords: ["thrissur"] },
  { id: "india-all", label: "Pan-India", group: "India", keywords: ["india"] },
];

export default function HackathonsPage() {
  const { isBookmarked, toggleBookmark } = useSaved();
  const [region, setRegion] = useState<Exclude<Region, "Online"> | "Everywhere">("Everywhere");
  const [modeFilter, setModeFilter] = useState<"All" | HackathonMode>("All");
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [locDropdownOpen, setLocDropdownOpen] = useState(false);
  const [locSearch, setLocSearch] = useState("");
  const locDropdownRef = useRef<HTMLDivElement>(null);
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlatformId[]>([]);
  const [platformDropdownOpen, setPlatformDropdownOpen] = useState(false);
  const platformDropdownRef = useRef<HTMLDivElement>(null);
  const [showEnded, setShowEnded] = useState(false);
  const urlFocusId = useSyncExternalStore(emptySubscribe, getUrlHackathonId, () => null);
  const [dismissedFocus, setDismissedFocus] = useState(false);
  const focusId = dismissedFocus ? null : urlFocusId;
  const [now, setNow] = useState<Date | null>(null);
  const [liveHackathons, setLiveHackathons] = useState<Hackathon[]>([]);
  const [isLive, setIsLive] = useState(false);
  const [syncingLive, setSyncingLive] = useState(true);
  const [syncedAtLabel, setSyncedAtLabel] = useState<string | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (locDropdownRef.current && !locDropdownRef.current.contains(e.target as Node)) {
        setLocDropdownOpen(false);
      }
      if (platformDropdownRef.current && !platformDropdownRef.current.contains(e.target as Node)) {
        setPlatformDropdownOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLocDropdownOpen(false);
        setPlatformDropdownOpen(false);
      }
    };
    window.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      window.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, []);

  const toggleLocation = (id: string) => {
    setSelectedLocations((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const togglePlatform = (id: PlatformId) => {
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const fetchLive = () => {
    setSyncingLive(true);
    fetch("/api/hackathons")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.live && Array.isArray(data.hackathons) && data.hackathons.length > 0) {
          setLiveHackathons(data.hackathons);
          setIsLive(true);
          setSyncedAtLabel(
            new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          );
        }
      })
      .catch(() => {})
      .finally(() => setSyncingLive(false));
  };

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setNow(new Date()));
    fetchLive();
    return () => window.cancelAnimationFrame(id);
  }, []);

  const resetAllFilters = () => {
    setRegion("Everywhere");
    setModeFilter("All");
    setSelectedLocations([]);
    setSelectedPlatforms([]);
    setShowEnded(false);
  };

  const allHackathons = useMemo(() => {
    if (liveHackathons.length === 0) return HACKATHONS;
    const seen = new Set(liveHackathons.map((h) => h.url.toLowerCase()));
    return [
      ...liveHackathons,
      ...HACKATHONS.filter((h) => !seen.has(h.url.toLowerCase())),
    ];
  }, [liveHackathons]);

  const enriched = useMemo(() => {
    const refDate = now ?? new Date("2026-12-25T12:00:00Z");
    return allHackathons.map((h) => ({
      ...h,
      status: getHackathonStatus(h.deadlineIso, refDate),
    }));
  }, [allHackathons, now]);

  const activeList = enriched.filter((h) => !h.status.isExpired);

  const filtered = useMemo(() => {
    if (focusId) {
      const exact = enriched.find((h) => h.id === focusId);
      if (exact) return [exact];
    }
    const activeLocKeywords = selectedLocations.flatMap(
      (id) => LOCATION_OPTIONS.find((opt) => opt.id === id)?.keywords ?? []
    );
    return enriched.filter((h) => {
      if (!showEnded && h.status.isExpired) return false;
      if (modeFilter !== "All" && getHackathonMode(h) !== modeFilter) return false;
      if (region !== "Everywhere" && h.region !== region) return false;
      if (selectedPlatforms.length > 0 && !selectedPlatforms.includes(getHackathonPlatform(h))) {
        return false;
      }
      if (activeLocKeywords.length > 0) {
        const hay = `${h.location} ${h.title} ${h.organizer}`.toLowerCase();
        if (!activeLocKeywords.some((kw) => hay.includes(kw))) return false;
      }
      return true;
    });
  }, [enriched, modeFilter, region, selectedLocations, selectedPlatforms, showEnded, focusId]);

  const closesSoonCount = activeList.filter((h) => h.status.daysLeft <= 7).length;
  const onlineCount = activeList.filter((h) => getHackathonMode(h) === "Online").length;
  const offlineCount = activeList.filter((h) => getHackathonMode(h) === "Offline").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <div className="text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>{" "}
          / Hackathons
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Hackathon calendar
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Open hackathons, online and offline, across India and worldwide.
          Countdowns show days left to apply / register.
        </p>

        <div className="flex flex-wrap gap-2 pt-1 text-xs">
          <span className="rounded-full bg-surface px-3 py-1.5 font-medium shadow-[inset_0_0_0_1px_var(--line)]">
            {activeList.length} open
          </span>
          <span className="rounded-full bg-rose-500/10 px-3 py-1.5 font-medium text-rose-700 dark:text-rose-300">
            {closesSoonCount} close this week
          </span>
          <span className="rounded-full bg-sky-500/10 px-3 py-1.5 font-medium text-sky-700 dark:text-sky-300">
            {onlineCount} online
          </span>
          {syncingLive ? (
            <span className="rounded-full bg-surface-2 px-3 py-1.5 font-medium text-muted-foreground">
              Syncing live feed…
            </span>
          ) : isLive ? (
            <span className="rounded-full bg-emerald-500/10 px-3 py-1.5 font-medium text-emerald-700 dark:text-emerald-300">
              Live feed synced{syncedAtLabel ? ` · ${syncedAtLabel}` : ""}
            </span>
          ) : null}
          <button
            type="button"
            onClick={fetchLive}
            disabled={syncingLive}
            className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1.5 font-medium text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3 w-3 ${syncingLive ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {REGIONS.map((r) => {
            const count =
              r === "Everywhere"
                ? activeList.length
                : activeList.filter((h) => h.region === r).length;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRegion(r)}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                  region === r
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
                }`}
              >
                {r} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["All", "Online", "Offline"] as const).map((m) => {
            const count =
              m === "All"
                ? activeList.length
                : m === "Online"
                ? onlineCount
                : offlineCount;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  modeFilter === m
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
                }`}
              >
                {m === "All" ? "All modes" : m} ({count})
              </button>
            );
          })}

          {/* Multi-select Platform Dropdown */}
          <div className="relative" ref={platformDropdownRef}>
            <button
              type="button"
              onClick={() => setPlatformDropdownOpen((v) => !v)}
              aria-expanded={platformDropdownOpen}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedPlatforms.length > 0 || platformDropdownOpen
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>
                {selectedPlatforms.length === 0
                  ? "All Platforms"
                  : `${selectedPlatforms.length} platform${selectedPlatforms.length > 1 ? "s" : ""}`}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  platformDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {platformDropdownOpen && (
              <div className="animate-pop-in absolute left-0 sm:right-0 sm:left-auto top-10 z-40 w-60 rounded-2xl border border-[var(--border)] bg-surface p-3 shadow-[var(--shadow-lift)] space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-faint">
                    Platforms
                  </span>
                  {selectedPlatforms.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedPlatforms([])}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                      Clear
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-0.5">
                  {PLATFORMS.map((plat) => {
                    const checked = selectedPlatforms.includes(plat.id);
                    const count = activeList.filter(
                      (h) => getHackathonPlatform(h) === plat.id
                    ).length;
                    return (
                      <button
                        key={plat.id}
                        type="button"
                        onClick={() => togglePlatform(plat.id)}
                        className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                          checked
                            ? "bg-brand-soft font-semibold text-brand-text"
                            : "text-foreground hover:bg-surface-2"
                        }`}
                      >
                        <span>
                          {plat.label}{" "}
                          <span className="text-muted-foreground">({count})</span>
                        </span>
                        {checked && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Multi-select Location Dropdown (West Bengal & India) */}
          <div className="relative" ref={locDropdownRef}>
            <button
              type="button"
              onClick={() => setLocDropdownOpen((v) => !v)}
              aria-expanded={locDropdownOpen}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedLocations.length > 0 || locDropdownOpen
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>
                {selectedLocations.length === 0
                  ? "India & WB Locations"
                  : `${selectedLocations.length} location${selectedLocations.length > 1 ? "s" : ""}`}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  locDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {locDropdownOpen && (
              <div className="animate-pop-in absolute right-0 top-10 z-40 w-72 rounded-2xl border border-[var(--border)] bg-surface p-3 shadow-[var(--shadow-lift)] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={locSearch}
                    onChange={(e) => setLocSearch(e.target.value)}
                    placeholder="Search WB or Indian city..."
                    className="h-8 flex-1 rounded-full neu-inset px-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                  {selectedLocations.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedLocations([])}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                      Clear
                    </button>
                  )}
                </div>

                <div className="max-h-64 overflow-y-auto space-y-3 pr-1">
                  {(["West Bengal", "India"] as const).map((groupName) => {
                    const q = locSearch.trim().toLowerCase();
                    const groupItems = LOCATION_OPTIONS.filter(
                      (o) =>
                        o.group === groupName &&
                        (!q || o.label.toLowerCase().includes(q))
                    );
                    if (groupItems.length === 0) return null;
                    return (
                      <div key={groupName} className="space-y-1">
                        <div className="px-2 text-[10.5px] font-semibold uppercase tracking-wider text-faint">
                          {groupName}
                        </div>
                        <div className="grid grid-cols-1 gap-0.5">
                          {groupItems.map((opt) => {
                            const checked = selectedLocations.includes(opt.id);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => toggleLocation(opt.id)}
                                className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                                  checked
                                    ? "bg-brand-soft font-semibold text-brand-text"
                                    : "text-foreground hover:bg-surface-2"
                                }`}
                              >
                                <span>{opt.label}</span>
                                {checked && <Check className="h-3.5 w-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowEnded((v) => !v)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              showEnded
                ? "bg-primary text-primary-foreground"
                : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
            }`}
          >
            {showEnded ? "Showing ended" : "Show ended"}
          </button>
          {focusId && (
            <button
              type="button"
              onClick={() => {
                setDismissedFocus(true);
                if (typeof window !== "undefined") {
                  window.history.replaceState(null, "", "/hackathons");
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3.5 py-1.5 text-xs font-medium text-brand-text hover:opacity-90 cursor-pointer"
            >
              <span>Showing shared hackathon</span>
              <X className="h-3.5 w-3.5" />
              <span>Show all</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-surface p-10 text-center shadow-[var(--shadow-card)] space-y-3">
          <p className="text-base font-medium text-foreground">
            No hackathons matched those filters.
          </p>
          <p className="text-sm text-muted-foreground">
            Try clearing your region, mode, platform, or city filters.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      ) : (
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((hack) => {
          const thumb = getHackathonThumb(hack);
          return (
          <a
            key={hack.id}
            href={hack.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`card-surface group flex flex-col justify-between overflow-hidden rounded-2xl p-5 ${
              hack.status.isExpired ? "opacity-65" : ""
            }`}
          >
            <div>
              {thumb && (
                <div className="-mx-5 -mt-5 mb-4 h-32 overflow-hidden border-b border-line bg-surface-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumb}
                    alt={hack.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              )}
              <div className="mb-3 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {hack.location} · {hack.organizer}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-medium ${
                    hack.status.isExpired
                      ? "bg-surface-2 text-faint"
                      : hack.status.daysLeft <= 1
                      ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  {hack.status.label}
                </span>
              </div>

              <h2 className="text-lg font-semibold text-foreground group-hover:text-brand-text transition-colors inline-flex items-center gap-1.5">
                {hack.title}
                <ArrowUpRight className="h-4 w-4 opacity-60" />
              </h2>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {hack.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[11.5px] text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-faint">
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                <span>Last date to apply: {hack.deadlineLabel}</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleBookmark({
                      key: `hack:${hack.id}`,
                      kind: "hackathon",
                      title: hack.title,
                      subtitle: `${hack.location} · ${hack.organizer}`,
                      url: hack.url,
                      meta: `Last date to apply: ${hack.deadlineLabel}`,
                    });
                  }}
                  title={isBookmarked(`hack:${hack.id}`) ? "Remove from saved" : "Save hackathon"}
                  aria-label={isBookmarked(`hack:${hack.id}`) ? "Unsave hackathon" : "Save hackathon"}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
                    isBookmarked(`hack:${hack.id}`)
                      ? "bg-brand-soft text-brand-text"
                      : "bg-surface-2 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Bookmark
                    className={`h-4 w-4 ${
                      isBookmarked(`hack:${hack.id}`) ? "fill-current" : ""
                    }`}
                  />
                </button>
                <ShareIconButton
                  title={hack.title}
                  path={`/hackathons?id=${encodeURIComponent(hack.id)}`}
                  size="md"
                />
              </div>
            </div>
          </a>
          );
        })}
      </div>
      )}
    </div>
  );
}
