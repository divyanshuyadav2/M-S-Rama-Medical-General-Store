import "server-only";
import { neon } from "@neondatabase/serverless";
import { Pool } from "pg";
import { INITIAL_STOCK, INITIAL_STOCK_DATE } from "@/data/initialStock";
import { MedicineItem } from "@/data/storeData";

/**
 * Postgres access for the stock list. On Vercel this is Neon (connected through the
 * Vercel Marketplace, which sets DATABASE_URL), queried over HTTP. A DATABASE_URL
 * pointing at localhost uses an ordinary Postgres connection instead, for local testing.
 * Tables are created on first use and filled once from initialStock.ts,
 * so a fresh database starts with the current list.
 */

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

// ---------------------------------------------------------------------------
// Connection

type Query = { text: string; values: unknown[] };
type Row = Record<string, unknown>;

/** Tagged template → parameterised query ($1, $2…). Values are never spliced into the SQL text. */
function sql(strings: TemplateStringsArray, ...values: unknown[]): Query {
  return { text: strings.reduce((text, part, i) => `${text}$${i}${part}`), values };
}

interface Database {
  run(query: Query): Promise<Row[]>;
  /** Runs every query, or none of them. */
  transaction(queries: Query[]): Promise<void>;
}

function isLocalDatabase(url: string): boolean {
  const host = new URL(url).hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

function neonDatabase(url: string): Database {
  const client = neon(url);
  return {
    run: (q) => client.query(q.text, q.values) as Promise<Row[]>,
    transaction: async (queries) => {
      if (queries.length === 0) return;
      await client.transaction(queries.map((q) => client.query(q.text, q.values)));
    },
  };
}

function localDatabase(url: string): Database {
  // Kept on globalThis so dev-server reloads reuse one pool instead of opening new connections.
  const cache = globalThis as typeof globalThis & { __stockPgPool?: Pool };
  const pool = (cache.__stockPgPool ??= new Pool({ connectionString: url, max: 5 }));
  return {
    run: async (q) => (await pool.query(q.text, q.values)).rows,
    transaction: async (queries) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        for (const q of queries) await client.query(q.text, q.values);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
  };
}

let database: Database | null = null;

function db(): Database {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. Connect a Neon database to the Vercel project.");
  }
  database ??= isLocalDatabase(url) ? localDatabase(url) : neonDatabase(url);
  return database;
}

// ---------------------------------------------------------------------------
// Schema and seed

let schemaReady: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  schemaReady ??= createAndSeed().catch((error) => {
    schemaReady = null;
    throw error;
  });
  return schemaReady;
}

async function createAndSeed() {
  await db().run(sql`
    CREATE TABLE IF NOT EXISTS medicines (
      id            TEXT PRIMARY KEY,
      brand_name    TEXT NOT NULL,
      generic_name  TEXT NOT NULL,
      manufacturer  TEXT NOT NULL,
      category      TEXT NOT NULL,
      pack_size     TEXT NOT NULL,
      schedule      TEXT NOT NULL,
      batch_no      TEXT NOT NULL,
      expiry_date   TEXT NOT NULL,
      quantity      INTEGER NOT NULL CHECK (quantity >= 0),
      status        TEXT NOT NULL,
      mrp           NUMERIC(10, 2),
      purchase_rate NUMERIC(10, 2),
      sale_rate     NUMERIC(10, 2),
      updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
  await db().run(sql`
    CREATE TABLE IF NOT EXISTS store_meta (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )`);

  // Seed exactly once. The flag (not an empty table) decides, so deleting every
  // medicine in /admin does not bring the sample list back.
  const seeded = await db().run(sql`SELECT 1 FROM store_meta WHERE key = 'seeded'`);
  if (seeded.length > 0) return;

  await db().transaction([
    ...INITIAL_STOCK.map((item) => insertQuery(item, true)),
    sql`INSERT INTO store_meta (key, value) VALUES ('last_stock_update', ${INITIAL_STOCK_DATE})
        ON CONFLICT (key) DO NOTHING`,
    sql`INSERT INTO store_meta (key, value) VALUES ('seeded', 'true') ON CONFLICT (key) DO NOTHING`,
  ]);
}

// ---------------------------------------------------------------------------
// Rows

type MedicineRow = {
  id: string;
  brand_name: string;
  generic_name: string;
  manufacturer: string;
  category: string;
  pack_size: string;
  schedule: string;
  batch_no: string;
  expiry_date: string;
  quantity: number;
  status: string;
  mrp: string | null;
  purchase_rate: string | null;
  sale_rate: string | null;
};

const toAmount = (value: string | null) => (value === null ? null : Number(value));

function toItem(row: MedicineRow): MedicineItem {
  return {
    id: row.id,
    brandName: row.brand_name,
    genericName: row.generic_name,
    manufacturer: row.manufacturer,
    category: row.category as MedicineItem["category"],
    packSize: row.pack_size,
    schedule: row.schedule as MedicineItem["schedule"],
    batchNo: row.batch_no,
    expiryDate: row.expiry_date,
    quantity: Number(row.quantity),
    status: row.status as MedicineItem["status"],
    // NUMERIC comes back as a string so no precision is lost; rates have 2 decimals.
    mrp: toAmount(row.mrp),
    purchaseRate: toAmount(row.purchase_rate),
    saleRate: toAmount(row.sale_rate),
  };
}

function insertQuery(item: MedicineItem, ignoreExisting = false): Query {
  const insert = sql`
    INSERT INTO medicines (id, brand_name, generic_name, manufacturer, category, pack_size, schedule,
      batch_no, expiry_date, quantity, status, mrp, purchase_rate, sale_rate)
    VALUES (${item.id}, ${item.brandName}, ${item.genericName}, ${item.manufacturer}, ${item.category},
      ${item.packSize}, ${item.schedule}, ${item.batchNo}, ${item.expiryDate}, ${item.quantity},
      ${item.status}, ${item.mrp}, ${item.purchaseRate}, ${item.saleRate})`;
  return ignoreExisting ? { ...insert, text: `${insert.text} ON CONFLICT (id) DO NOTHING` } : insert;
}

function updateQuery(item: MedicineItem): Query {
  return sql`
    UPDATE medicines SET
      brand_name = ${item.brandName}, generic_name = ${item.genericName},
      manufacturer = ${item.manufacturer}, category = ${item.category},
      pack_size = ${item.packSize}, schedule = ${item.schedule}, batch_no = ${item.batchNo},
      expiry_date = ${item.expiryDate}, quantity = ${item.quantity}, status = ${item.status},
      mrp = ${item.mrp}, purchase_rate = ${item.purchaseRate}, sale_rate = ${item.saleRate},
      updated_at = now()
    WHERE id = ${item.id}
    RETURNING id`;
}

function lastUpdateQuery(isoTimestamp: string): Query {
  return sql`
    INSERT INTO store_meta (key, value) VALUES ('last_stock_update', ${isoTimestamp})
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
}

/** The next free MED-### ids, in order. */
async function nextIds(count: number): Promise<string[]> {
  const rows = await db().run(sql`
    SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM 5) AS INTEGER)), 0) + 1 AS next
    FROM medicines WHERE id ~ '^MED-[0-9]+$'`);
  const first = Number(rows[0]?.next ?? 1);
  return Array.from({ length: count }, (_, i) => `MED-${String(first + i).padStart(3, "0")}`);
}

// ---------------------------------------------------------------------------
// Public API

export async function listMedicines(): Promise<MedicineItem[]> {
  await ensureSchema();
  const rows = await db().run(sql`SELECT * FROM medicines ORDER BY lower(brand_name), id`);
  return (rows as MedicineRow[]).map(toItem);
}

export async function getMedicine(id: string): Promise<MedicineItem | null> {
  await ensureSchema();
  const rows = (await db().run(sql`SELECT * FROM medicines WHERE id = ${id}`)) as MedicineRow[];
  return rows[0] ? toItem(rows[0]) : null;
}

export async function getLastStockUpdate(): Promise<string> {
  await ensureSchema();
  const rows = await db().run(sql`SELECT value FROM store_meta WHERE key = 'last_stock_update'`);
  return typeof rows[0]?.value === "string" ? rows[0].value : INITIAL_STOCK_DATE;
}

export async function setLastStockUpdate(isoTimestamp: string): Promise<void> {
  await ensureSchema();
  await db().run(lastUpdateQuery(isoTimestamp));
}

/** Adds a medicine with the next free MED-### id and returns that id. */
export async function createMedicine(item: Omit<MedicineItem, "id">): Promise<string> {
  await ensureSchema();
  const [id] = await nextIds(1);
  await db().run(insertQuery({ ...item, id }));
  return id;
}

/** Returns false when no medicine has this id. */
export async function updateMedicine(item: MedicineItem): Promise<boolean> {
  await ensureSchema();
  return (await db().run(updateQuery(item))).length > 0;
}

/** Sets only the quantity (and the status that follows from it). Returns false when the id is unknown. */
export async function updateQuantity(
  id: string,
  quantity: number,
  status: MedicineItem["status"]
): Promise<boolean> {
  await ensureSchema();
  const rows = await db().run(sql`
    UPDATE medicines SET quantity = ${quantity}, status = ${status}, updated_at = now()
    WHERE id = ${id}
    RETURNING id`);
  return rows.length > 0;
}

export async function deleteMedicine(id: string): Promise<void> {
  await ensureSchema();
  await db().run(sql`DELETE FROM medicines WHERE id = ${id}`);
}

/**
 * Applies a spreadsheet upload in one transaction: updates existing medicines,
 * adds new ones with fresh ids, and optionally stamps the weekly update time.
 */
export async function applyStockImport(changes: {
  updates: MedicineItem[];
  additions: Omit<MedicineItem, "id">[];
  stockUpdatedAt?: string;
}): Promise<void> {
  await ensureSchema();
  const ids = await nextIds(changes.additions.length);
  await db().transaction([
    ...changes.updates.map(updateQuery),
    ...changes.additions.map((item, i) => insertQuery({ ...item, id: ids[i] })),
    ...(changes.stockUpdatedAt ? [lastUpdateQuery(changes.stockUpdatedAt)] : []),
  ]);
}
