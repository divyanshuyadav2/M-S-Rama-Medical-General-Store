"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { MedicineItem } from "@/data/storeData";
import { adminUrl } from "@/lib/adminPath";
import { checkPassword, endSession, isAdmin, startSession } from "@/lib/auth";
import * as db from "@/lib/db";
import {
  describeChanges,
  InputError,
  parseMedicine,
  parseQuantity,
  statusFor,
} from "@/lib/medicineInput";
import { STOCK_TAG } from "@/lib/stock";
import type { SheetField, SheetRecord } from "@/lib/stockSheet";

export type ActionResult = { ok: true } | { ok: false; error: string };

const NOT_LOGGED_IN = "Your session has expired. Refresh the page and log in again.";
const SAVE_FAILED = "Could not save to the database. Please try again in a moment.";
const NOT_FOUND = "This medicine is no longer in the list. Refresh the page.";

export async function login(_prev: string | null, formData: FormData): Promise<string | null> {
  const password = String(formData.get("password") ?? "");
  if (!checkPassword(password)) {
    // Slows down password guessing.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return "Wrong password.";
  }
  await startSession();
  redirect(adminUrl());
}

export async function logout(): Promise<void> {
  await endSession();
  // To the home page: the secret address is only given out after the password.
  redirect("/");
}

async function adminChange(change: () => Promise<string | void>): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: NOT_LOGGED_IN };
  try {
    const problem = await change();
    if (problem) return { ok: false, error: problem };
  } catch (error) {
    if (error instanceof InputError) return { ok: false, error: error.message };
    console.error("Admin change failed", error);
    return { ok: false, error: SAVE_FAILED };
  }
  updateTag(STOCK_TAG);
  return { ok: true };
}

/** Adds a medicine when formData has no id, otherwise updates that medicine. */
export async function saveMedicine(formData: FormData): Promise<ActionResult> {
  return adminChange(async () => {
    const item = parseMedicine((field) => {
      const value = formData.get(field);
      return typeof value === "string" ? value : undefined;
    });
    const id = String(formData.get("id") ?? "");
    if (!id) {
      await db.createMedicine(item);
      return;
    }
    if (!(await db.updateMedicine({ ...item, id }))) return NOT_FOUND;
  });
}

export async function setQuantity(id: string, rawQuantity: string): Promise<ActionResult> {
  return adminChange(async () => {
    const quantity = parseQuantity(String(rawQuantity));
    const current = await db.getMedicine(id);
    if (!current) return NOT_FOUND;
    await db.updateQuantity(id, quantity, statusFor(quantity, current.status));
  });
}

export async function removeMedicine(id: string): Promise<ActionResult> {
  return adminChange(() => db.deleteMedicine(id));
}

export async function markStockUpdated(): Promise<ActionResult> {
  return adminChange(() => db.setLastStockUpdate(new Date().toISOString()));
}

// ---------------------------------------------------------------------------
// Spreadsheet upload

const MAX_IMPORT_ROWS = 2000;
const MAX_PROBLEMS_SHOWN = 25;

const nameKey = (brandName: string, packSize = "") => `${brandName}|${packSize}`.replace(/\s+/g, "").toUpperCase();

/**
 * Medicines with this brand name, and this pack size when the sheet has one. A
 * medicine saved without a pack size also matches a row that has one, so the
 * sheet fills it in.
 */
function findByName(items: MedicineItem[], brandName: string, packSize: string | undefined): MedicineItem[] {
  if (!brandName) return [];
  if (!packSize) return items.filter((item) => nameKey(item.brandName) === nameKey(brandName));
  const exact = items.filter((item) => nameKey(item.brandName, item.packSize) === nameKey(brandName, packSize));
  if (exact.length > 0) return exact;
  return items.filter((item) => !item.packSize.trim() && nameKey(item.brandName) === nameKey(brandName));
}

export interface ImportPreview {
  /** One line per medicine that will change, e.g. "MED-002 Dolo 650: Quantity 120 → 80". */
  changes: string[];
  /** Brand names of rows that match no medicine, which become new ones. */
  additions: string[];
  unchanged: number;
  /** Medicines in the list that the sheet does not mention. They are left as they are. */
  notInSheet: number;
}

export type ImportResult =
  | { ok: true; applied: boolean; preview: ImportPreview }
  | { ok: false; error: string; problems?: string[] };

/**
 * Checks an uploaded sheet against the current list. With apply = false it only
 * reports what would change; with apply = true it saves every change in one
 * transaction (all rows or none). A row updates the medicine with its ID or, without
 * an ID, the one with the same brand name and pack size; any other row is added.
 * Columns missing from the sheet keep their current values, and so do empty cells
 * in a row matched by name.
 */
export async function importStock(
  records: SheetRecord[],
  options: {
    apply: boolean;
    markUpdated: boolean;
  }
): Promise<ImportResult> {
  if (!(await isAdmin())) return { ok: false, error: NOT_LOGGED_IN };
  if (!Array.isArray(records) || records.length === 0) {
    return { ok: false, error: "The sheet has no medicines in it." };
  }
  if (records.length > MAX_IMPORT_ROWS) {
    return { ok: false, error: `The sheet has ${records.length} rows. Upload at most ${MAX_IMPORT_ROWS} at a time.` };
  }

  let current: MedicineItem[];
  try {
    current = await db.listMedicines();
  } catch (error) {
    console.error("Import: could not read medicines", error);
    return { ok: false, error: SAVE_FAILED };
  }
  const byId = new Map(current.map((item) => [item.id.toUpperCase(), item]));

  const problems: string[] = [];
  const seenIds = new Set<string>();
  const seenNew = new Set<string>();
  const updates: MedicineItem[] = [];
  const additions: Omit<MedicineItem, "id">[] = [];
  const preview: ImportPreview = { changes: [], additions: [], unchanged: 0, notInSheet: 0 };

  for (const record of records) {
    const rowNumber = Number(record?.rowNumber) || 0;
    const values = (record?.values ?? {}) as Partial<Record<SheetField, unknown>>;
    const get = (field: SheetField) => (typeof values[field] === "string" ? (values[field] as string) : undefined);
    const id = (get("id") ?? "").trim().toUpperCase();

    try {
      let existing: MedicineItem | undefined;
      let read = get;
      if (id) {
        existing = byId.get(id);
        if (!existing) throw new InputError(`ID ${id} is not in the list. Leave the ID empty to add a new medicine.`);
      } else {
        const matches = findByName(current, get("brandName") ?? "", get("packSize"));
        if (matches.length > 1) {
          throw new InputError(`${get("brandName")} matches ${matches.length} medicines. Put the ID in this row.`);
        }
        existing = matches[0];
        // An empty cell means the report has no value, not that the saved one should go.
        if (existing) read = (field) => get(field) || undefined;
      }

      if (existing) {
        if (seenIds.has(existing.id.toUpperCase())) {
          throw new InputError(`${existing.brandName} appears more than once in the sheet.`);
        }
        seenIds.add(existing.id.toUpperCase());
        const fields = parseMedicine(read, existing);
        // A name match ignores case and spacing; keep the saved spelling, and the saved
        // pack size unless there was none.
        if (!id) Object.assign(fields, { brandName: existing.brandName, packSize: existing.packSize || fields.packSize });
        const diff = describeChanges(existing, fields);
        if (diff.length === 0) {
          preview.unchanged++;
        } else {
          updates.push({ ...fields, id: existing.id });
          preview.changes.push(`${existing.id} ${fields.brandName}: ${diff.join(", ")}`);
        }
      } else {
        if (get("quantity") === undefined) throw new InputError("Quantity is missing.");
        const fields = parseMedicine((field) => (field === "quantity" ? (get(field) ?? "0") : get(field)));
        const key = nameKey(fields.brandName, fields.packSize);
        if (seenNew.has(key)) throw new InputError(`${fields.brandName} appears more than once in the sheet.`);
        seenNew.add(key);
        additions.push(fields);
        preview.additions.push(fields.packSize ? `${fields.brandName} (pack ${fields.packSize})` : fields.brandName);
      }
    } catch (error) {
      if (!(error instanceof InputError)) throw error;
      const name = get("brandName");
      problems.push(`Row ${rowNumber}${name ? ` (${name})` : ""}: ${error.message}`);
    }
  }

  if (problems.length > 0) {
    const shown = problems.slice(0, MAX_PROBLEMS_SHOWN);
    if (problems.length > shown.length) shown.push(`…and ${problems.length - shown.length} more.`);
    return {
      ok: false,
      error: `Nothing was saved. Fix ${problems.length === 1 ? "this row" : `these ${problems.length} rows`} and upload again.`,
      problems: shown,
    };
  }

  preview.notInSheet = current.filter((item) => !seenIds.has(item.id.toUpperCase())).length;

  if (!options.apply) return { ok: true, applied: false, preview };

  try {
    await db.applyStockImport({
      updates,
      additions,
      stockUpdatedAt: options.markUpdated ? new Date().toISOString() : undefined,
    });
  } catch (error) {
    console.error("Import failed", error);
    return { ok: false, error: `${SAVE_FAILED} Nothing was changed.` };
  }
  updateTag(STOCK_TAG);
  return { ok: true, applied: true, preview };
}
