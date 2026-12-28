"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Circle, FlaskConical, GraduationCap, Search } from "lucide-react";
import { useSession } from "@/components/AuthProvider";
import { UnlockMoreCard } from "@/components/UnlockMoreCard";
import researchThumbnails from "@/data/research-thumbnails.json";

const RESEARCH_THUMBNAILS = researchThumbnails as Record<string, string | undefined>;

const GUEST_RESEARCH_LIMIT = 2;

type Tab = "faculty" | "drdo" | "roadmap";

interface FacultyEntry {
  id: string;
  institute: string;
  department: string;
  focus: string;
  portalUrl: string;
}

interface DrdoLab {
  id: string;
  code: string;
  name: string;
  city: string;
  domain: string;
  url: string;
}

interface RoadmapStep {
  id: string;
  phase: string;
  title: string;
  detail: string;
  resourceLabel: string;
  resourceUrl: string;
}

const FACULTY_DIRECTORY: FacultyEntry[] = [
  {
    id: "iisc-csa",
    institute: "IISc Bengaluru",
    department: "Computer Science & Automation (CSA)",
    focus: "Systems, ML, Theory, Security",
    portalUrl: "https://www.csa.iisc.ac.in/people-faculty/",
  },
  {
    id: "iitb-cse",
    institute: "IIT Bombay",
    department: "Computer Science & Engineering",
    focus: "AI/ML, Networks, Compilers, Graphics",
    portalUrl: "https://www.cse.iitb.ac.in/people/faculty",
  },
  {
    id: "iitd-cse",
    institute: "IIT Delhi",
    department: "Computer Science & Engineering",
    focus: "Distributed Systems, Vision, NLP, Algorithms",
    portalUrl: "https://www.cse.iitd.ac.in/index.php/2011-12-29-23-14-30/faculty",
  },
  {
    id: "iitm-cse",
    institute: "IIT Madras",
    department: "Computer Science & Engineering",
    focus: "Data Science, Hardware, Security, AI",
    portalUrl: "https://www.cse.iitm.ac.in/listpeople.php?arg=MSQw",
  },
  {
    id: "iitkgp-cse",
    institute: "IIT Kharagpur",
    department: "Computer Science & Engineering",
    focus: "VLSI, Embedded, ML, Information Retrieval",
    portalUrl: "https://cse.iitkgp.ac.in/?faculty.html",
  },
  {
    id: "iitk-cse",
    institute: "IIT Kanpur",
    department: "Computer Science & Engineering",
    focus: "Cybersecurity, Crypto, AI, Systems",
    portalUrl: "https://www.cse.iitk.ac.in/pages/Faculty.html",
  },
  {
    id: "iiith-research",
    institute: "IIIT Hyderabad",
    department: "Research Centers (CVIT, LTRC, SERC)",
    focus: "Computer Vision, NLP, Software Engineering",
    portalUrl: "https://www.iiit.ac.in/people/faculty/",
  },
  {
    id: "nit-dgp",
    institute: "NIT Durgapur",
    department: "CSE & ECE Faculty Directory",
    focus: "IoT, Signal Processing, ML, Networks",
    portalUrl: "https://nitdgp.ac.in/p/departments",
  },
];

const DRDO_LABS: DrdoLab[] = [
  {
    id: "cair",
    code: "CAIR",
    name: "Centre for Artificial Intelligence & Robotics",
    city: "Bengaluru",
    domain: "AI, Robotics, Autonomous Systems, Cyber Security",
    url: "https://www.drdo.gov.in/drdo/labs-and-establishments/centre-artificial-intelligence-robotics-cair",
  },
  {
    id: "sspl",
    code: "SSPL",
    name: "Solid State Physics Laboratory",
    city: "Delhi",
    domain: "Semiconductors, Photonics, Materials & Devices",
    url: "https://www.drdo.gov.in/drdo/labs-and-establishments/solid-state-physics-laboratory-sspl",
  },
  {
    id: "deal",
    code: "DEAL",
    name: "Defence Electronics Applications Laboratory",
    city: "Dehradun",
    domain: "Satcom, RF, Microwave, Wireless Communications",
    url: "https://www.drdo.gov.in/drdo/labs-and-establishments/defence-electronics-applications-laboratory-deal",
  },
  {
    id: "dare",
    code: "DARE",
    name: "Defence Avionics Research Establishment",
    city: "Bengaluru",
    domain: "Avionics, Embedded Systems, Radar & EW",
    url: "https://www.drdo.gov.in/drdo/labs-and-establishments/defence-avionics-research-establishment-dare",
  },
  {
    id: "drdl",
    code: "DRDL",
    name: "Defence Research & Development Laboratory",
    city: "Hyderabad",
    domain: "Aerodynamics, Propulsion, Guidance & Control",
    url: "https://www.drdo.gov.in/drdo/labs-and-establishments/defence-research-development-laboratory-drdl",
  },
  {
    id: "issa",
    code: "ISSA",
    name: "Institute for Systems Studies & Analyses",
    city: "Delhi",
    domain: "Modeling, Simulation, Operations Research",
    url: "https://www.drdo.gov.in/drdo/labs-and-establishments/institute-systems-studies-analyses-issa",
  },
  {
    id: "sag",
    code: "SAG",
    name: "Scientific Analysis Group",
    city: "Delhi",
    domain: "Cryptology, Information Security, Signal Analysis",
    url: "https://www.drdo.gov.in/drdo/labs-and-establishments/scientific-analysis-group-sag",
  },
  {
    id: "drdo-all",
    code: "DRDO HQ",
    name: "All DRDO Labs & Internship Directory",
    city: "Pan-India",
    domain: "Official DRDO Labs, Directors & Student Training Info",
    url: "https://www.drdo.gov.in/drdo/labs-establishment",
  },
];

const ROADMAP_STEPS: RoadmapStep[] = [
  {
    id: "step-1",
    phase: "Phase 1 · Foundations",
    title: "Pick 1–2 Focused Research Domains",
    detail: "Choose a narrow area (e.g. Computer Vision, Distributed Systems, VLSI, or Cryptology) instead of generic 'AI/Web'.",
    resourceLabel: "Papers With Code",
    resourceUrl: "https://paperswithcode.com/",
  },
  {
    id: "step-2",
    phase: "Phase 2 · Reading",
    title: "Read 5–10 Recent Papers & Summarize",
    detail: "Use the 3-pass method: skim abstract/figures, understand method, then reproduce baseline code.",
    resourceLabel: "Google Scholar",
    resourceUrl: "https://scholar.google.com/",
  },
  {
    id: "step-3",
    phase: "Phase 3 · Proof of Work",
    title: "Build 1 Reproducible Implementation",
    detail: "Publish clean GitHub code with benchmarks, ablations, and a concise README—professors check repos before replying.",
    resourceLabel: "arXiv CS",
    resourceUrl: "https://arxiv.org/archive/cs",
  },
  {
    id: "step-4",
    phase: "Phase 4 · Outreach",
    title: "Shortlist 15–20 Faculty or DRDO Labs",
    detail: "Match your mini-project to each professor's or lab's last 2 years of publications and apply through official portals.",
    resourceLabel: "DRDO Labs",
    resourceUrl: "https://www.drdo.gov.in/drdo/labs-establishment",
  },
];

const STORAGE_KEY = "campushive-research-roadmap";

export default function ResearchDeskPage() {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";
  const [tab, setTab] = useState<Tab>("faculty");
  const [query, setQuery] = useState("");
  const [doneIds, setDoneIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setDoneIds(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleStep = (id: string) => {
    setDoneIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const q = query.trim().toLowerCase();

  const filteredFaculty = useMemo(
    () =>
      FACULTY_DIRECTORY.filter(
        (f) =>
          !q ||
          f.institute.toLowerCase().includes(q) ||
          f.department.toLowerCase().includes(q) ||
          f.focus.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredDrdo = useMemo(
    () =>
      DRDO_LABS.filter(
        (d) =>
          !q ||
          d.code.toLowerCase().includes(q) ||
          d.name.toLowerCase().includes(q) ||
          d.city.toLowerCase().includes(q) ||
          d.domain.toLowerCase().includes(q)
      ),
    [q]
  );

  const visibleFaculty = isAuthenticated
    ? filteredFaculty
    : filteredFaculty.slice(0, GUEST_RESEARCH_LIMIT);
  const visibleDrdo = isAuthenticated
    ? filteredDrdo
    : filteredDrdo.slice(0, GUEST_RESEARCH_LIMIT);
  const visibleRoadmap = isAuthenticated
    ? ROADMAP_STEPS
    : ROADMAP_STEPS.slice(0, GUEST_RESEARCH_LIMIT);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          <span className="text-foreground">Research Desk</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Research &amp; DRDO Directory
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
              Official IIT/IISc/NIT faculty directories, DRDO research labs, and a
              step-by-step preparation roadmap.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-brand-text">
            <FlaskConical className="h-3.5 w-3.5" />
            {doneIds.length}/{ROADMAP_STEPS.length} Roadmap Steps Done
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "faculty" as const, label: "Faculty Directory" },
            { id: "drdo" as const, label: "DRDO Labs & Directors" },
            { id: "roadmap" as const, label: "Resource Roadmap" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                tab === item.id
                  ? "bg-foreground text-background"
                  : "border border-line bg-surface text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab !== "roadmap" && (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === "faculty"
                  ? "Search institute, dept, or domain..."
                  : "Search DRDO lab, city, or domain..."
              }
              className="w-full rounded-full border border-line bg-surface py-1.5 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-indigo-500 focus:outline-none"
            />
          </div>
        )}
      </div>

      {tab === "faculty" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleFaculty.map((f) => {
              const thumb = RESEARCH_THUMBNAILS[f.id];
              return (
            <a
              key={f.id}
              href={f.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="card-surface group flex flex-col justify-between overflow-hidden rounded-2xl p-5"
            >
              <div>
                {thumb && (
                  <div className="-mx-5 -mt-5 mb-4 h-32 overflow-hidden border-b border-line bg-surface-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb}
                      alt={f.institute}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-4 w-4 text-indigo-500" />
                      <h2 className="text-base font-semibold text-foreground group-hover:text-brand-text">
                        {f.institute}
                      </h2>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                  </div>
                  <p className="text-xs font-medium text-foreground/90">{f.department}</p>
                  <p className="text-xs text-muted-foreground">{f.focus}</p>
                </div>
              </div>
              <div className="mt-4 border-t border-line/60 pt-3 text-[11px] font-medium text-brand-text">
                Open Official Faculty Directory →
              </div>
            </a>
              );
            })}
          </div>
          {!isAuthenticated && filteredFaculty.length > visibleFaculty.length && (
            <UnlockMoreCard
              title={`+${filteredFaculty.length - visibleFaculty.length} more IIT / IISc / NIT directories`}
              description="Sign in with Google to unlock all official faculty directories, DRDO labs, and the full research roadmap."
              nextPath="/research"
            />
          )}
        </div>
      )}

      {tab === "drdo" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleDrdo.map((d) => {
              const thumb = RESEARCH_THUMBNAILS[d.id];
              return (
            <a
              key={d.id}
              href={d.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card-surface group flex flex-col justify-between overflow-hidden rounded-2xl p-5"
            >
              <div>
                {thumb && (
                  <div className="-mx-5 -mt-5 mb-4 h-32 overflow-hidden border-b border-line bg-surface-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb}
                      alt={d.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {d.code} · {d.city}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                  </div>
                  <h2 className="text-base font-semibold text-foreground group-hover:text-brand-text">
                    {d.name}
                  </h2>
                  <p className="text-xs text-muted-foreground">{d.domain}</p>
                </div>
              </div>
              <div className="mt-4 border-t border-line/60 pt-3 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                View Official DRDO Lab &amp; Director Page →
              </div>
            </a>
              );
            })}
          </div>
          {!isAuthenticated && filteredDrdo.length > visibleDrdo.length && (
            <UnlockMoreCard
              title={`+${filteredDrdo.length - visibleDrdo.length} more DRDO labs & directorates`}
              description="Sign in with Google to access the complete DRDO lab directory and research preparation roadmap."
              nextPath="/research"
            />
          )}
        </div>
      )}

      {tab === "roadmap" && (
        <div className="space-y-4">
          {visibleRoadmap.map((step) => {
            const done = doneIds.includes(step.id);
            const visibleFaculty = isAuthenticated
    ? filteredFaculty
    : filteredFaculty.slice(0, GUEST_RESEARCH_LIMIT);
  const visibleDrdo = isAuthenticated
    ? filteredDrdo
    : filteredDrdo.slice(0, GUEST_RESEARCH_LIMIT);
  const visibleRoadmap = isAuthenticated
    ? ROADMAP_STEPS
    : ROADMAP_STEPS.slice(0, GUEST_RESEARCH_LIMIT);

  return (
              <div
                key={step.id}
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center transition-colors ${
                  done
                    ? "border-emerald-500/40 bg-emerald-500/5"
                    : "border-line bg-surface"
                }`}
              >
                <button
                  onClick={() => toggleStep(step.id)}
                  className="flex items-start gap-3 text-left"
                >
                  {done ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                  ) : (
                    <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                  )}
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-text">
                      {step.phase}
                    </div>
                    <h3 className="text-base font-semibold text-foreground">
                      {step.title}
                    </h3>
                    <p className="text-xs text-muted-foreground">{step.detail}</p>
                  </div>
                </button>

                <a
                  href={step.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3.5 py-1.5 text-xs font-medium text-foreground hover:border-indigo-500/40"
                >
                  <span>{step.resourceLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            );
          })}
          {!isAuthenticated && ROADMAP_STEPS.length > visibleRoadmap.length && (
            <UnlockMoreCard
              title={`+${ROADMAP_STEPS.length - visibleRoadmap.length} more research roadmap steps`}
              description="Sign in with Google to unlock the full step-by-step research internship and paper-reading roadmap."
              nextPath="/research"
            />
          )}
        </div>
      )}
    </div>
  );
}
