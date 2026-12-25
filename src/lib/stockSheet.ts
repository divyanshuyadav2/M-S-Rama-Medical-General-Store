import { MedicineItem } from "@/data/storeData";

/**
 * The stock spreadsheet: one column per medicine field. Downloads use these
 * headers, and uploads are matched against them by name (case and spacing ignored),
 * so the downloaded sheet can be edited in Excel and uploaded again.
 */

export type SheetField = keyof MedicineItem;

export const SHEET_COLUMNS: { field: SheetField; header: string; aliases?: string[] }[] = [
  { field: "id", header: "ID" },
  { field: "brandName", header: "Brand Name", aliases: ["Brand", "Medicine", "Medicine Name"] },
  { field: "genericName", header: "Generic Name / Salt", aliases: ["Generic Name", "Generic Composition", "Salt"] },
  { field: "manufacturer", header: "Manufacturer", aliases: ["Company"] },
  { field: "category", header: "Category" },
  { field: "packSize", header: "Pack Size", aliases: ["Pack"] },
  { field: "schedule", header: "Schedule" },
  { field: "batchNo", header: "Batch No", aliases: ["Batch", "Batch Number"] },
  { field: "expiryDate", header: "Expiry (MM/YYYY)", aliases: ["Expiry", "Expiry Date", "Exp"] },
  { field: "quantity", header: "Quantity", aliases: ["Qty", "Available Qty", "Stock"] },
  { field: "status", header: "Status" },
  { field: "mrp", header: "MRP (INR)", aliases: ["MRP"] },
  { field: "purchaseRate", header: "PTR (INR)", aliases: ["PTR", "Purchase Rate (INR)", "Purchase Rate", "Purchase Price"] },
  { field: "saleRate", header: "PTC (INR)", aliases: ["PTC", "Sale Rate (INR)", "Sale Rate", "Sale Price", "Selling Price"] },
];

export const STATUS_LABELS: Record<MedicineItem["status"], string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
};

export function sheetHeaders(): string[] {
  return SHEET_COLUMNS.map((c) => c.header);
}

export function medicineToSheetRow(item: MedicineItem): (string | number)[] {
  return SHEET_COLUMNS.map(({ field }) => {
    if (field === "status") return STATUS_LABELS[item.status];
    if (field === "mrp" || field === "purchaseRate" || field === "saleRate") return item[field]?.toFixed(2) ?? "";
    return item[field];
  });
}

/** One data row of an uploaded sheet. A field is absent when its column is not in the sheet. */
export interface SheetRecord {
  /** Row number as Excel shows it, for error messages. */
  rowNumber: number;
  values: Partial<Record<SheetField, string>>;
}

const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

const HEADER_LOOKUP = new Map<string, SheetField>(
  SHEET_COLUMNS.flatMap(({ field, header, aliases = [] }) =>
    [header, ...aliases].map((name) => [normalize(name), field] as const)
  )
);

/**
 * Finds the header row (the first row with a "Brand Name" or "ID" column, among the
 * first 10) and reads the rows under it until the first empty row.
 */
export function tableToRecords(table: string[][]): { records: SheetRecord[] } | { error: string } {
  const headerIndex = table
    .slice(0, 10)
    .findIndex((row) => row.some((cell) => ["brandname", "id"].includes(normalize(cell))));
  if (headerIndex === -1) {
    return { error: 'No header row found. The sheet needs an "ID" or "Brand Name" column.' };
  }

  const columns = new Map<number, SheetField>();
  table[headerIndex].forEach((cell, index) => {
    const field = HEADER_LOOKUP.get(normalize(cell));
    if (field && ![...columns.values()].includes(field)) columns.set(index, field);
  });

  const records: SheetRecord[] = [];
  for (let r = headerIndex + 1; r < table.length; r++) {
    const row = table[r];
    if (row.every((cell) => cell.trim() === "")) break;
    const values: SheetRecord["values"] = {};
    for (const [index, field] of columns) values[field] = (row[index] ?? "").trim();
    records.push({ rowNumber: r + 1, values });
  }
  if (records.length === 0) return { error: "The sheet has a header row but no medicines under it." };
  return { records };
}
