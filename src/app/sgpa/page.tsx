"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, Check, Copy, Plus, Trash2 } from "lucide-react";

type FormulaId = "ugc-makaut-vtu" | "anna-aktu" | "mumbai" | "scale-95";

interface FormulaOption {
  id: FormulaId;
  label: string;
  rule: string;
  convert: (sgpa: number) => number;
}

const FORMULAS: FormulaOption[] = [
  {
    id: "ugc-makaut-vtu",
    label: "UGC CBCS / MAKAUT / VTU",
    rule: "(SGPA − 0.75) × 10",
    convert: (s) => Math.max(0, (s - 0.75) * 10),
  },
  {
    id: "anna-aktu",
    label: "Anna University / AKTU",
    rule: "SGPA × 10",
    convert: (s) => s * 10,
  },
  {
    id: "mumbai",
    label: "Mumbai University (CBCGS Engg)",
    rule: "(7.1 × SGPA) + 11",
    convert: (s) => Math.min(100, 7.1 * s + 11),
  },
  {
    id: "scale-95",
    label: "9.5× Scale (CBSE / Select Autonomous)",
    rule: "SGPA × 9.5",
    convert: (s) => s * 9.5,
  },
];

const GRADES = [
  { label: "O / S (10)", points: 10 },
  { label: "E / A+ (9)", points: 9 },
  { label: "A (8)", points: 8 },
  { label: "B+ / B (7)", points: 7 },
  { label: "C (6)", points: 6 },
  { label: "D / P (5)", points: 5 },
  { label: "F (0)", points: 0 },
];

interface SubjectRow {
  id: number;
  name: string;
  credits: number;
  points: number;
}

export default function UniversalSgpaPage() {
  const [activeTab, setActiveTab] = useState<"sgpa" | "attendance" | "cgpa">("sgpa");
  const [formulaId, setFormulaId] = useState<FormulaId>("ugc-makaut-vtu");
  const [copied, setCopied] = useState(false);

  // Attendance calculator state
  const [totalClasses, setTotalClasses] = useState(40);
  const [attendedClasses, setAttendedClasses] = useState(32);
  const [targetPct, setTargetPct] = useState(75);

  // Target CGPA predictor state
  const [currCgpa, setCurrCgpa] = useState(7.8);
  const [doneCredits, setDoneCredits] = useState(80);
  const [semCredits, setSemCredits] = useState(22);
  const [goalCgpa, setGoalCgpa] = useState(8.2);
  const [rows, setRows] = useState<SubjectRow[]>([
    { id: 1, name: "Subject 1 (Core)", credits: 4, points: 9 },
    { id: 2, name: "Subject 2 (Core)", credits: 3, points: 8 },
    { id: 3, name: "Subject 3 (Core)", credits: 3, points: 9 },
    { id: 4, name: "Lab / Practical", credits: 2, points: 10 },
  ]);

  const formula = FORMULAS.find((f) => f.id === formulaId) ?? FORMULAS[0];

  const { sgpa, percentage, totalCredits } = useMemo(() => {
    const creds = rows.reduce((sum, r) => sum + (Number(r.credits) || 0), 0);
    if (creds <= 0) return { sgpa: 0, percentage: 0, totalCredits: 0 };
    const weighted = rows.reduce(
      (sum, r) => sum + (Number(r.credits) || 0) * r.points,
      0
    );
    const val = weighted / creds;
    return {
      sgpa: val,
      percentage: formula.convert(val),
      totalCredits: creds,
    };
  }, [rows, formula]);

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { id: Date.now(), name: `Subject ${prev.length + 1}`, credits: 3, points: 8 },
    ]);
  };

  const removeRow = (id: number) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  const copyResult = () => {
    const text = `SGPA: ${sgpa.toFixed(2)} | Percentage: ${percentage.toFixed(1)}% (${formula.label}) — calculated on CampusHive`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const attendanceStats = useMemo(() => {
    const held = Math.max(0, Number(totalClasses) || 0);
    const att = Math.min(held, Math.max(0, Number(attendedClasses) || 0));
    const req = Math.min(99, Math.max(1, Number(targetPct) || 75)) / 100;
    const currentPct = held > 0 ? (att / held) * 100 : 0;
    if (held === 0) return { currentPct: 0, canBunk: 0, needAttend: 0 };
    if (att / held >= req) {
      const canBunk = Math.max(0, Math.floor(att / req - held));
      return { currentPct, canBunk, needAttend: 0 };
    }
    const needAttend = Math.max(0, Math.ceil((req * held - att) / (1 - req)));
    return { currentPct, canBunk: 0, needAttend };
  }, [totalClasses, attendedClasses, targetPct]);

  const neededSgpa = useMemo(() => {
    const c1 = Math.max(0, Number(doneCredits) || 0);
    const c2 = Math.max(1, Number(semCredits) || 1);
    const cur = Math.max(0, Number(currCgpa) || 0);
    const goal = Math.max(0, Number(goalCgpa) || 0);
    return (goal * (c1 + c2) - cur * c1) / c2;
  }, [currCgpa, doneCredits, semCredits, goalCgpa]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          <span className="text-foreground">SGPA Calculator</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Student Academic Calculators
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              Open for every engineering college in India — SGPA, 75% attendance,
              and target CGPA predictor.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-brand-text">
            <Calculator className="h-3.5 w-3.5" />
            All Universities
          </span>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {[
            { id: "sgpa" as const, label: "SGPA & %" },
            { id: "attendance" as const, label: "75% Attendance" },
            { id: "cgpa" as const, label: "Target CGPA" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === t.id
                  ? "bg-foreground text-background"
                  : "border border-line bg-surface text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "sgpa" && (
      <div className="rounded-3xl border border-line bg-surface p-6 space-y-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-5">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              University Conversion Formula
            </label>
            <select
              value={formulaId}
              onChange={(e) => setFormulaId(e.target.value as FormulaId)}
              className="w-full sm:w-80 rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
            >
              {FORMULAS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} — {f.rule}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-6">
            <div>
              <div className="text-xs text-muted-foreground">SGPA</div>
              <div className="font-mono text-3xl font-bold text-foreground">
                {sgpa.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Percentage</div>
              <div className="font-mono text-3xl font-bold text-emerald-500">
                {percentage.toFixed(1)}%
              </div>
            </div>
            <button
              type="button"
              onClick={copyResult}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3.5 py-2 text-xs font-medium text-foreground hover:border-indigo-500/40 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {rows.map((row) => (
            <div
              key={row.id}
              className="grid grid-cols-12 items-center gap-2 rounded-2xl bg-surface-2 p-3"
            >
              <input
                type="text"
                value={row.name}
                onChange={(e) =>
                  setRows((prev) =>
                    prev.map((r) => (r.id === row.id ? { ...r, name: e.target.value } : r))
                  )
                }
                className="col-span-12 sm:col-span-5 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs text-foreground focus:border-indigo-500 focus:outline-none"
                placeholder="Subject name"
              />
              <input
                type="number"
                min={0}
                max={10}
                step={0.5}
                value={row.credits}
                onChange={(e) =>
                  setRows((prev) =>
                    prev.map((r) =>
                      r.id === row.id ? { ...r, credits: Number(e.target.value) } : r
                    )
                  )
                }
                className="col-span-5 sm:col-span-2 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs text-foreground focus:border-indigo-500 focus:outline-none"
                aria-label="Credits"
              />
              <select
                value={row.points}
                onChange={(e) =>
                  setRows((prev) =>
                    prev.map((r) =>
                      r.id === row.id ? { ...r, points: Number(e.target.value) } : r
                    )
                  )
                }
                className="col-span-5 sm:col-span-4 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs text-foreground focus:border-indigo-500 focus:outline-none"
              >
                {GRADES.map((g) => (
                  <option key={g.points} value={g.points}>
                    {g.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => removeRow(row.id)}
                aria-label="Remove subject"
                className="col-span-2 sm:col-span-1 flex justify-center rounded-xl p-1.5 text-muted-foreground hover:text-rose-500 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-4 py-2 text-xs font-medium text-foreground hover:border-indigo-500/40 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add subject</span>
          </button>
          <span className="text-xs text-muted-foreground">
            Total Credits: <strong className="text-foreground">{totalCredits}</strong> ·
            Formula: <span className="font-mono">{formula.rule}</span>
          </span>
        </div>
      </div>
      )}

      {activeTab === "attendance" && (
        <div className="rounded-3xl border border-line bg-surface p-6 space-y-6 shadow-[var(--shadow-card)]">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Classes Held</label>
              <input
                type="number"
                min={0}
                value={totalClasses}
                onChange={(e) => setTotalClasses(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Classes Attended</label>
              <input
                type="number"
                min={0}
                value={attendedClasses}
                onChange={(e) => setAttendedClasses(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Target %</label>
              <input
                type="number"
                min={1}
                max={99}
                value={targetPct}
                onChange={(e) => setTargetPct(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-surface-2 p-5">
            <div>
              <div className="text-xs text-muted-foreground">Current Attendance</div>
              <div className="font-mono text-3xl font-bold text-foreground">
                {attendanceStats.currentPct.toFixed(1)}%
              </div>
            </div>
            <div className="text-sm font-medium">
              {attendanceStats.needAttend > 0 ? (
                <span className="text-amber-500">
                  Attend the next <strong>{attendanceStats.needAttend}</strong> classes
                  continuously to reach {targetPct}%.
                </span>
              ) : (
                <span className="text-emerald-500">
                  Safe! You can skip <strong>{attendanceStats.canBunk}</strong>{" "}
                  classes and still stay at {targetPct}%.
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "cgpa" && (
        <div className="rounded-3xl border border-line bg-surface p-6 space-y-6 shadow-[var(--shadow-card)]">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Current CGPA</label>
              <input
                type="number"
                min={0}
                max={10}
                step={0.01}
                value={currCgpa}
                onChange={(e) => setCurrCgpa(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Completed Credits</label>
              <input
                type="number"
                min={0}
                value={doneCredits}
                onChange={(e) => setDoneCredits(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">This Sem Credits</label>
              <input
                type="number"
                min={1}
                value={semCredits}
                onChange={(e) => setSemCredits(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Target CGPA</label>
              <input
                type="number"
                min={0}
                max={10}
                step={0.01}
                value={goalCgpa}
                onChange={(e) => setGoalCgpa(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-surface-2 p-5">
            <div>
              <div className="text-xs text-muted-foreground">Required SGPA This Semester</div>
              <div
                className={`font-mono text-3xl font-bold ${
                  neededSgpa > 10 ? "text-rose-500" : "text-emerald-500"
                }`}
              >
                {neededSgpa.toFixed(2)}
              </div>
            </div>
            <div className="text-xs text-muted-foreground">
              {neededSgpa > 10
                ? "Target exceeds 10.00 SGPA for this semester — try a slightly lower target."
                : neededSgpa <= 0
                  ? "You have already secured this target CGPA!"
                  : `Score ${neededSgpa.toFixed(2)} SGPA across ${semCredits} credits to hit ${goalCgpa} CGPA.`}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
