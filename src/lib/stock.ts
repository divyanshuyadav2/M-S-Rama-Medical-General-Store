import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { INITIAL_STOCK, INITIAL_STOCK_DATE } from "@/data/initialStock";
import { MedicineItem, STORE_PROFILE, StockSnapshot } from "@/data/storeData";
import { getLastStockUpdate, isDbConfigured, listMedicines } from "@/lib/db";
import { formatStockUpdate } from "@/lib/formatDates";

/** Tag on the public stock list; every /admin change calls updateTag(STOCK_TAG). */
export const STOCK_TAG = "stock";

/** Purchase rates leave the server only when the shop publishes its PTR. */
function forPublic(items: MedicineItem[]): MedicineItem[] {
  return STORE_PROFILE.showPtrPublicly ? items : items.map((item) => ({ ...item, purchaseRate: null }));
}

/**
 * The stock list shown on the public site. Cached, so the home page stays static;
 * an admin change expires it at once. Without DATABASE_URL (local dev before the
 * database is connected) it falls back to the list in initialStock.ts.
 */
export async function getPublicStock(): Promise<StockSnapshot> {
  "use cache";
  cacheTag(STOCK_TAG);
  cacheLife("days");

  if (!isDbConfigured()) {
    return { items: forPublic(INITIAL_STOCK), ...formatStockUpdate(INITIAL_STOCK_DATE) };
  }

  const [items, lastUpdate] = await Promise.all([listMedicines(), getLastStockUpdate()]);
  return { items: forPublic(items), ...formatStockUpdate(lastUpdate) };
}
