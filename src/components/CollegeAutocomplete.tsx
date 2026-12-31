"use client";

import { useState } from "react";
import {
  MAJOR_INDIAN_COLLEGES,
  WEST_BENGAL_COLLEGES,
} from "@/data/colleges";

const ALL_COLLEGE_SUGGESTIONS = [...WEST_BENGAL_COLLEGES, ...MAJOR_INDIAN_COLLEGES];

interface CollegeAutocompleteProps {
  id?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}

export function CollegeAutocomplete({
  id,
  value,
  onChange,
  placeholder = "Type college name (or pick from suggestions)",
  className = "",
}: CollegeAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const q = value.trim().toLowerCase();
  const matches = q
    ? ALL_COLLEGE_SUGGESTIONS.filter(
        (c) => c.toLowerCase().includes(q) && c.toLowerCase() !== q
      ).slice(0, 8)
    : ALL_COLLEGE_SUGGESTIONS.slice(0, 6);

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        value={value}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        placeholder={placeholder}
        maxLength={120}
        required
        className={
          className ||
          "w-full rounded-xl border border-line bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-faint focus:border-brand focus:outline-none"
        }
      />
      {open && matches.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-[var(--shadow-lift)]">
          {matches.map((college) => (
            <button
              key={college}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(college);
                setOpen(false);
              }}
              className="block w-full rounded-lg px-3 py-2 text-left text-xs text-foreground hover:bg-surface-2 transition-colors cursor-pointer"
            >
              {college}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
