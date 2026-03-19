"use client";

import { useEffect, useMemo, useState } from "react";
import { INDUSTRY_OPTIONS, getIndustryLabel } from "@/lib/industry-options";

type IndustryPickerProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

export function IndustryPicker({ label, value, onChange }: IndustryPickerProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setQuery(getIndustryLabel(value));
  }, [value]);

  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return INDUSTRY_OPTIONS;
    }

    return INDUSTRY_OPTIONS.filter((option) => {
      return (
        option.label.toLowerCase().includes(normalizedQuery) ||
        option.value.toLowerCase().includes(normalizedQuery) ||
        option.keywords.some((keyword) => keyword.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [query]);

  return (
    <label className="grid gap-2">
      <span className="text-sm muted-copy">{label}</span>
      <div className="relative">
        <input
          className="field"
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            window.setTimeout(() => {
              setOpen(false);
              setQuery(getIndustryLabel(value));
            }, 120);
          }}
          placeholder="Search industry"
          value={query}
        />
        {open ? (
          <div
            className="absolute left-0 right-0 top-[calc(100%+0.4rem)] z-20 max-h-72 overflow-y-auto border bg-white"
            style={{ borderColor: "var(--border)", boxShadow: "var(--shadow)" }}
          >
            {filteredOptions.length ? (
              filteredOptions.map((option) => (
                <button
                  className="industry-option"
                  key={option.value}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    onChange(option.value);
                    setQuery(option.label);
                    setOpen(false);
                  }}
                  type="button"
                >
                  <span>{option.label}</span>
                </button>
              ))
            ) : (
              <div className="px-5 py-4 text-sm muted-copy">
                No industry match found.
              </div>
            )}
          </div>
        ) : null}
      </div>
    </label>
  );
}
