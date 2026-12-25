import {
  MEDICINE_CATEGORIES,
  MedicineItem,
  SCHEDULE_TYPES,
  STOCK_STATUSES,
} from "@/data/storeData";
import { STATUS_LABELS } from "@/lib/stockSheet";

/**
 * Turns submitted text (from the edit form or an uploaded sheet) into a valid
 * medicine. Throws InputError with a message for the shop owner.
 */

export class InputError extends Error {}

type Fields = Omit<MedicineItem, "id">;
/** Returns a field's text, or undefined when the field was not submitted at all. */
type Getter = (field: keyof Fields) => string | undefined;

const LABELS: Record<keyof Fields, string> = {
  brandName: "Brand name",
  genericName: "Generic name / salt",
  manufacturer: "Manufacturer",
  category: "Category",
  packSize: "Pack size",
  schedule: "Schedule",
  batchNo: "Batch no.",
  expiryDate: "Expiry",
  quantity: "Quantity",
  status: "Status",
  mrp: "MRP",
  purchaseRate: "PTR",
  saleRate: "PTC",
};

const MAX_LENGTH: Partial<Record<keyof Fields, number>> = { packSize: 80, batchNo: 40 };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function monthYear(month: number, year: number): string | null {
  if (year < 100) year += 2000;
  if (month < 1 || month > 12 || year < 2000 || year > 2100) return null;
  return `${String(month).padStart(2, "0")}/${year}`;
}

/**
 * Accepts the ways Excel tends to rewrite "08/2028": 8/2028, 08-2028, Aug-28,
 * Aug 2028, 01/08/2028 (day first), 2028-08-01, or an Excel date number.
 */
export function normalizeExpiry(raw: string): string | null {
  const text = raw.trim();
  let m: RegExpMatchArray | null;
  if ((m = text.match(/^(\d{1,2})[/.-](\d{4}|\d{2})$/))) return monthYear(+m[1], +m[2]);
  if ((m = text.match(/^\d{1,2}[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/))) return monthYear(+m[1], +m[2]);
  if ((m = text.match(/^(\d{4})[/.-](\d{1,2})(?:[/.-]\d{1,2})?$/))) return monthYear(+m[2], +m[1]);
  if ((m = text.match(/^([a-z]{3})[a-z]*[\s/.-]+(\d{2}|\d{4})$/i))) {
    const month = MONTHS.indexOf(m[1].toLowerCase()) + 1;
    return month ? monthYear(month, +m[2]) : null;
  }
  if (/^\d{5}(\.\d+)?$/.test(text)) {
    // Excel stores dates as days since 30 Dec 1899.
    const date = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(text)) * 86_400_000);
    return monthYear(date.getUTCMonth() + 1, date.getUTCFullYear());
  }
  return null;
}

function parseNumber(raw: string): number {
  return Number(raw.replace(/₹|rs\.?|inr|,|\s/gi, ""));
}

function parseStatus(raw: string): MedicineItem["status"] | null {
  const key = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return (STOCK_STATUSES as readonly string[]).includes(key) ? (key as MedicineItem["status"]) : null;
}

/** Zero stock is always out of stock; stock above zero is never shown as out of stock. */
export function statusFor(quantity: number, chosen: MedicineItem["status"]): MedicineItem["status"] {
  if (quantity === 0) return "out_of_stock";
  if (chosen === "out_of_stock") return "in_stock";
  return chosen;
}

export function parseQuantity(raw: string): number {
  const value = parseNumber(raw);
  if (raw.trim() === "" || !Number.isInteger(value) || value < 0 || value > 1_000_000) {
    throw new InputError("Quantity must be a whole number, 0 or more.");
  }
  return value;
}

/**
 * Builds a medicine from submitted fields. With `existing`, a field that was not
 * submitted keeps its current value. Only brand name and quantity are required;
 * any other field may be empty, meaning not recorded.
 */
export function parseMedicine(get: Getter, existing?: MedicineItem): Fields {
  /** null when the field was not submitted and there is a current value to keep. */
  const read = (field: keyof Fields): string | null => {
    const value = get(field);
    if (value !== undefined) return value.trim();
    return existing ? null : "";
  };

  const text = (field: "brandName" | "genericName" | "manufacturer" | "packSize" | "batchNo"): string => {
    const value = read(field);
    if (value === null) return existing![field];
    if (!value && field === "brandName") throw new InputError(`${LABELS[field]} cannot be empty.`);
    const max = MAX_LENGTH[field] ?? 200;
    if (value.length > max) throw new InputError(`${LABELS[field]} is too long (max ${max} characters).`);
    return value;
  };

  const choice = <T extends string>(field: "category" | "schedule", options: readonly T[]): T | "" => {
    const value = read(field);
    if (value === null) return existing![field] as T | "";
    if (!value) return "";
    const match = options.find((o) => o.toLowerCase() === value.toLowerCase());
    if (!match) throw new InputError(`${LABELS[field]} must be one of: ${options.join(", ")}.`);
    return match;
  };

  const amount = (field: "mrp" | "purchaseRate" | "saleRate"): number | null => {
    const value = read(field);
    if (value === null) return existing![field];
    if (value === "") return null;
    const number = parseNumber(value);
    if (!Number.isFinite(number) || number < 0 || number > 10_000_000) {
      throw new InputError(`${LABELS[field]} must be a number, 0 or more.`);
    }
    return Math.round(number * 100) / 100;
  };

  const expiryText = read("expiryDate");
  let expiryDate = existing?.expiryDate ?? "";
  if (expiryText === "") {
    expiryDate = "";
  } else if (expiryText !== null) {
    const normalized = normalizeExpiry(expiryText);
    if (!normalized) throw new InputError(`Expiry "${expiryText}" is not valid. Use MM/YYYY, for example 08/2028.`);
    expiryDate = normalized;
  }

  const quantityText = read("quantity");
  const quantity = quantityText === null ? existing!.quantity : parseQuantity(quantityText);

  const statusText = read("status");
  let status: MedicineItem["status"] = existing?.status ?? "in_stock";
  if (statusText) {
    const parsed = parseStatus(statusText);
    if (!parsed) throw new InputError(`Status must be "In stock", "Low stock" or "Out of stock".`);
    status = parsed;
  }

  const fields: Fields = {
    brandName: text("brandName"),
    genericName: text("genericName"),
    manufacturer: text("manufacturer"),
    category: choice("category", MEDICINE_CATEGORIES),
    packSize: text("packSize"),
    schedule: choice("schedule", SCHEDULE_TYPES),
    batchNo: text("batchNo"),
    expiryDate,
    quantity,
    status: statusFor(quantity, status),
    mrp: amount("mrp"),
    purchaseRate: amount("purchaseRate"),
    saleRate: amount("saleRate"),
  };
  if (fields.saleRate !== null && fields.mrp !== null && fields.saleRate > fields.mrp) {
    throw new InputError("PTC cannot be more than the MRP.");
  }
  return fields;
}

/** Human-readable list of what differs, e.g. "Quantity 120 → 80". Empty when nothing changed. */
export function describeChanges(before: MedicineItem, after: Fields): string[] {
  const shown = (field: keyof Fields, item: Fields) => {
    if (field === "status") return STATUS_LABELS[item.status];
    if (field === "mrp" || field === "purchaseRate" || field === "saleRate") return item[field]?.toFixed(2) ?? "—";
    return String(item[field]) || "—";
  };
  return (Object.keys(LABELS) as (keyof Fields)[])
    .filter((field) => shown(field, before) !== shown(field, after))
    .map((field) => `${LABELS[field]} ${shown(field, before)} → ${shown(field, after)}`);
}
