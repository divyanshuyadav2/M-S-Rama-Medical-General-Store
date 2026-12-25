import "server-only";
import { MedicineItem } from "@/data/storeData";

/**
 * The list a new database starts with. Empty: the shop adds its medicines in the
 * admin (upload a sheet, or add them one by one).
 */
export const INITIAL_STOCK: MedicineItem[] = [];

/** Shown as the "last update" until the first upload sets it. */
export const INITIAL_STOCK_DATE = "2026-12-25T00:00:00+05:30";
