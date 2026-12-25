"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export const PAGE_SIZE = 25;

/** Which rows of a list of `total` belong to `page`, keeping the page in range when the list shrinks. */
export function pageBounds(total: number, page: number) {
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(Math.max(page, 1), pageCount);
  const start = (current - 1) * PAGE_SIZE;
  return { current, pageCount, start, end: Math.min(start + PAGE_SIZE, total) };
}

interface PaginationProps {
  total: number;
  page: number;
  onChange: (page: number) => void;
  labels?: { previous: string; next: string; page: string };
}

const buttonClass =
  "inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

export function Pagination({
  total,
  page,
  onChange,
  labels = { previous: "Previous", next: "Next", page: "Page" },
}: PaginationProps) {
  const { current, pageCount, start, end } = pageBounds(total, page);
  if (pageCount === 1) return null;

  return (
    <nav aria-label="Pagination" className="no-print mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-slate-500">
        {start + 1}–{end} / {total}
      </p>
      <div className="flex items-center gap-2">
        <button type="button" disabled={current === 1} onClick={() => onChange(current - 1)} className={buttonClass}>
          <ChevronLeft className="h-4 w-4" /> {labels.previous}
        </button>
        <label className="flex items-center gap-1.5 text-sm text-slate-600">
          {labels.page}
          <select
            value={current}
            onChange={(e) => onChange(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm"
          >
            {Array.from({ length: pageCount }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
          / {pageCount}
        </label>
        <button type="button" disabled={current === pageCount} onClick={() => onChange(current + 1)} className={buttonClass}>
          {labels.next} <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
