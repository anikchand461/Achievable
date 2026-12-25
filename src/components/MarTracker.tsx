"use client";

import { useEffect, useState } from "react";
import { Award, CheckCircle2, Circle } from "lucide-react";

interface MarActivity {
  id: string;
  label: string;
  points: number;
  hint: string;
}

const MAR_ACTIVITIES: MarActivity[] = [
  {
    id: "moocs-1",
    label: "NPTEL / SWAYAM MOOCs Certificate",
    points: 20,
    hint: "12-week course (also counts toward Honours / MOOCs credits)",
  },
  {
    id: "sih-prayukti",
    label: "Hackathon / SIH / HIT Prayukti Tech Fest",
    points: 20,
    hint: "College or national hackathon participation / finals",
  },
  {
    id: "project-expo",
    label: "Technical Project Exhibition / Paper",
    points: 20,
    hint: "Departmental project showcase or IEEE/conference paper",
  },
  {
    id: "oss-contest",
    label: "Open Source PR / Coding Competition",
    points: 15,
    hint: "GSoC, Hacktoberfest, CodeChef/LeetCode rated contests",
  },
  {
    id: "nss-social",
    label: "Blood Donation / NSS / Community Drive",
    points: 15,
    hint: "Campus NSS camp, blood donation, or rural outreach",
  },
  {
    id: "club-workshop",
    label: "HIT Club Workshop (ACM / IEEE / GDG)",
    points: 10,
    hint: "Attending or organizing hands-on campus workshops",
  },
];

export function MarTracker() {
  const [checked, setChecked] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("hit-mar-checked");
      if (raw) setChecked(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        localStorage.setItem("hit-mar-checked", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const totalPoints = MAR_ACTIVITIES.filter((a) =>
    checked.includes(a.id)
  ).reduce((sum, a) => sum + a.points, 0);

  const pct = Math.min(100, totalPoints);

  return (
    <div className="rounded-3xl bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-honey-text">
            <Award className="h-4 w-4" />
            <span>MAKAUT MAR Tracker</span>
          </div>
          <h2 className="text-xl font-semibold">
            100-Point MAR Checklist for HIT Students
          </h2>
          <p className="text-sm text-muted-foreground">
            Track your Mandatory Additional Requirements (25 pts/year target,
            100 total for B.Tech). Saved in your browser.
          </p>
        </div>

        <div className="rounded-2xl bg-surface-2 px-4 py-2.5 text-right">
          <div className="font-mono text-2xl font-bold text-foreground">
            {totalPoints}
            <span className="text-sm font-normal text-faint">/100</span>
          </div>
          <div className="text-[11px] text-muted-foreground">MAR points</div>
        </div>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full bg-brand transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {MAR_ACTIVITIES.map((item) => {
          const isDone = checked.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggle(item.id)}
              className={`flex items-start gap-3 rounded-2xl p-4 text-left transition-colors cursor-pointer ${
                isDone
                  ? "bg-emerald-500/10 ring-1 ring-emerald-500/30"
                  : "bg-surface-2 hover:bg-background"
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <Circle className="h-5 w-5 text-faint shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {item.label}
                  </span>
                  <span className="rounded-full bg-background px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                    +{item.points}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{item.hint}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
