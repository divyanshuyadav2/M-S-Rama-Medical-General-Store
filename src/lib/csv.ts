/** CSV export that opens correctly in Excel, including Hindi text and the ₹ sign. */

type Cell = string | number;

function escapeCell(value: Cell): string {
  const text = String(value);
  // Quote cells that contain a comma, quote or line break, and double any quotes inside.
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(headers: string[], rows: Cell[][]): string {
  return [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

/** Today's date in the browser's time zone, as YYYY-MM-DD, for file names. */
export function todayStamp(): string {
  return new Date().toLocaleDateString("en-CA");
}

export function downloadCsv(fileName: string, csv: string): void {
  // The byte-order mark tells Excel the file is UTF-8.
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
