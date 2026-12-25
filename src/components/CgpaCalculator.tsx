"use client";

import { useState } from "react";
import { Calculator, Plus, Trash2 } from "lucide-react";

const GRADE_POINTS: Record<string, number> = {
  O: 10,
  E: 9,
  A: 8,
  B: 7,
  C: 6,
  D: 5,
  F: 2,
};

interface SubjectRow {
  id: string;
  name: string;
  credits: number;
  grade: keyof typeof GRADE_POINTS;
}

const INITIAL_ROWS: SubjectRow[] = [
  { id: "1", name: "Data Structures / Core 1", credits: 3, grade: "E" },
  { id: "2", name: "Operating Systems / Core 2", credits: 3, grade: "O" },
  { id: "3", name: "DBMS / Core 3", credits: 3, grade: "A" },
  { id: "4", name: "Core Lab", credits: 2, grade: "O" },
];

export function CgpaCalculator() {
  const [rows, setRows] = useState<SubjectRow[]>(INITIAL_ROWS);

  const totalCredits = rows.reduce((sum, r) => sum + (Number(r.credits) || 0), 0);
  const weightedPoints = rows.reduce(
    (sum, r) => sum + (Number(r.credits) || 0) * (GRADE_POINTS[r.grade] ?? 0),
    0
  );
  const sgpa = totalCredits > 0 ? weightedPoints / totalCredits : 0;
  const percentage = sgpa > 0 ? Math.max(0, (sgpa - 0.75) * 10) : 0;

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        name: `Subject ${prev.length + 1}`,
        credits: 3,
        grade: "E",
      },
    ]);
  };

  const removeRow = (id: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const updateRow = (id: string, patch: Partial<SubjectRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  return (
    <div className="rounded-3xl bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-text">
            <Calculator className="h-4 w-4" />
            <span>MAKAUT Formula</span>
          </div>
          <h2 className="text-xl font-semibold">
            SGPA &amp; Percentage Calculator
          </h2>
          <p className="text-sm text-muted-foreground">
            Uses MAKAUT&apos;s 10-point scale (O=10, E=9, A=8, B=7, C=6, D=5)
            and <code className="font-mono text-xs">(SGPA − 0.75) × 10</code>.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-surface-2 px-4 py-2 text-right">
            <div className="font-mono text-2xl font-bold text-foreground">
              {sgpa.toFixed(2)}
            </div>
            <div className="text-[11px] text-muted-foreground">SGPA</div>
          </div>
          <div className="rounded-2xl bg-surface-2 px-4 py-2 text-right">
            <div className="font-mono text-2xl font-bold text-brand-text">
              {percentage.toFixed(1)}%
            </div>
            <div className="text-[11px] text-muted-foreground">Equivalent</div>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        {rows.map((row) => (
          <div
            key={row.id}
            className="grid grid-cols-12 items-center gap-2 rounded-xl bg-surface-2 p-2.5"
          >
            <input
              type="text"
              value={row.name}
              onChange={(e) => updateRow(row.id, { name: e.target.value })}
              aria-label="Subject name"
              className="col-span-12 sm:col-span-7 h-9 rounded-lg bg-background px-3 text-xs sm:text-sm text-foreground shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
            />
            <input
              type="number"
              min={1}
              max={10}
              step={0.5}
              value={row.credits}
              onChange={(e) =>
                updateRow(row.id, { credits: Number(e.target.value) })
              }
              aria-label="Credits"
              className="col-span-5 sm:col-span-2 h-9 rounded-lg bg-background px-2 text-center font-mono text-xs sm:text-sm text-foreground shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
            />
            <select
              value={row.grade}
              onChange={(e) => updateRow(row.id, { grade: e.target.value })}
              aria-label="Grade"
              className="col-span-5 sm:col-span-2 h-9 rounded-lg bg-background px-2 font-mono text-xs sm:text-sm text-foreground shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
            >
              {Object.entries(GRADE_POINTS).map(([g, pts]) => (
                <option key={g} value={g}>
                  {g} ({pts})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => removeRow(row.id)}
              aria-label="Remove subject"
              className="col-span-2 sm:col-span-1 inline-flex h-9 items-center justify-center rounded-lg text-faint hover:text-foreground cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addRow}
        className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-4 py-2 text-xs font-medium text-foreground hover:bg-background shadow-[inset_0_0_0_1px_var(--line)] cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" />
        Add subject
      </button>
    </div>
  );
}
