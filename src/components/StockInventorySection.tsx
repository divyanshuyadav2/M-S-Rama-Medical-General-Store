"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Download,
  RefreshCw,
  PackageCheck,
  AlertTriangle,
  XCircle,
  Layers,
  Filter,
} from "lucide-react";
import { MedicineItem, STORE_PROFILE, StockSnapshot } from "@/data/storeData";
import { Locale, TRANSLATIONS } from "@/data/translations";
import { downloadCsv, toCsv, todayStamp } from "@/lib/csv";
import { pageBounds, Pagination } from "./Pagination";

interface StockInventorySectionProps {
  locale: Locale;
  stock: StockSnapshot;
  /** Text typed in the search box at the top of the page. */
  initialSearch?: string;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

const STATUS_STYLES = {
  in_stock: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  low_stock: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
  out_of_stock: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
} as const;

const SCHEDULE_STYLES: Record<Exclude<MedicineItem["schedule"], "">, string> = {
  OTC: "bg-slate-100 text-slate-700",
  H: "bg-sky-50 text-sky-700 ring-1 ring-sky-600/20",
  H1: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
  "C/C1": "bg-violet-50 text-violet-700 ring-1 ring-violet-600/20",
};

export function StockInventorySection({ locale, stock, initialSearch = "" }: StockInventorySectionProps) {
  const items = stock.items;
  const t = TRANSLATIONS[locale];
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [letter, setLetter] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [page, setPage] = useState(1);

  // A column appears once at least one medicine has a value for it.
  const has = useMemo(
    () => ({
      batch: items.some((i) => i.batchNo || i.expiryDate),
      schedule: items.some((i) => i.schedule),
    }),
    [items]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((item) => item.category).filter(Boolean)));
    return ["all", ...unique];
  }, [items]);

  const summary = useMemo(() => {
    return {
      total: items.length,
      inStock: items.filter((i) => i.status === "in_stock").length,
      lowStock: items.filter((i) => i.status === "low_stock").length,
      outOfStock: items.filter((i) => i.status === "out_of_stock").length,
    };
  }, [items]);

  const letters = useMemo(() => {
    const used = new Set(items.map((item) => item.brandName.charAt(0).toUpperCase()));
    const other = [...used].some((c) => !LETTERS.includes(c));
    return [...(other ? ["#"] : []), ...LETTERS.filter((c) => used.has(c))];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesQuery =
        !q ||
        item.brandName.toLowerCase().includes(q) ||
        item.genericName.toLowerCase().includes(q) ||
        item.manufacturer.toLowerCase().includes(q) ||
        item.batchNo.toLowerCase().includes(q);
      const matchesCategory =
        selectedCategory === "all" || item.category === selectedCategory;
      const matchesStatus =
        selectedStatus === "all" || item.status === selectedStatus;
      const first = item.brandName.charAt(0).toUpperCase();
      const matchesLetter = !letter || (letter === "#" ? !LETTERS.includes(first) : first === letter);
      return matchesQuery && matchesCategory && matchesStatus && matchesLetter;
    });
  }, [items, searchQuery, selectedCategory, selectedStatus, letter]);

  const statusLabel = (status: MedicineItem["status"]) => {
    if (status === "in_stock") return t.inStock;
    if (status === "low_stock") return t.lowStock;
    return t.outOfStock;
  };

  const { start, end } = pageBounds(filteredItems.length, page);

  // Keeps the top of the list in view when the page changes.
  const changePage = (next: number) => {
    setPage(next);
    document.getElementById("stock-list")?.scrollIntoView();
  };

  const money = (value: number | null) => (value === null ? "—" : `₹${value.toFixed(2)}`);

  // Always shown, with a dash where a price has not been entered yet.
  const rateColumns = [
    { key: "mrp" as const, label: t.colMrp },
    ...(STORE_PROFILE.showPtrPublicly ? [{ key: "purchaseRate" as const, label: t.colPurchase }] : []),
    { key: "saleRate" as const, label: t.colSale },
  ];

  const columnCount = 3 + Number(has.batch) + Number(has.schedule) + rateColumns.length;

  const handleExportCsv = () => {
    const headers = [
      "Brand Name",
      "Pack Size",
      "Available Qty",
      "Status",
      ...(has.batch ? ["Batch No", "Expiry"] : []),
      ...(has.schedule ? ["Schedule"] : []),
      ...rateColumns.map((column) => column.label.replace("₹", "INR")),
    ];
    const rows = filteredItems.map((item) => [
      item.brandName,
      item.packSize,
      item.quantity,
      statusLabel(item.status),
      ...(has.batch ? [item.batchNo, item.expiryDate] : []),
      ...(has.schedule ? [item.schedule] : []),
      ...rateColumns.map((column) => item[column.key]?.toFixed(2) ?? ""),
    ]);
    downloadCsv(`medicine-stock-${todayStamp()}.csv`, toCsv(headers, rows));
  };

  return (
    <section id="stock" className="scroll-mt-24 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading & Weekly Timestamp */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-600/20">
              <RefreshCw className="h-3.5 w-3.5" />
              {t.ribbonWeekly}
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {t.secStockTitle}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600 sm:text-base">
              {t.secStockSub}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-teal-200/80 bg-teal-50/70 px-4 py-3 text-xs sm:text-sm">
            <div>
              <p className="font-medium text-teal-800">{t.lastUpdated}</p>
              <p className="font-semibold text-slate-900">
                {locale === "hi"
                  ? stock.lastUpdate.hi
                  : stock.lastUpdate.en}
              </p>
            </div>
            <div className="hidden h-8 w-px bg-teal-200 sm:block" />
            <div>
              <p className="font-medium text-teal-800">{t.nextUpdate}</p>
              <p className="font-semibold text-slate-900">
                {locale === "hi"
                  ? stock.nextUpdate.hi
                  : stock.nextUpdate.en}
              </p>
            </div>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">{t.totalItems}</span>
              <Layers className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{summary.total}</p>
          </div>
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 shadow-xs">
            <div className="flex items-center justify-between text-emerald-700">
              <span className="text-xs font-medium">{t.inStock}</span>
              <PackageCheck className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-800">{summary.inStock}</p>
          </div>
          {summary.lowStock > 0 && (
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 shadow-xs">
            <div className="flex items-center justify-between text-amber-700">
              <span className="text-xs font-medium">{t.lowStock}</span>
              <AlertTriangle className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-800">{summary.lowStock}</p>
          </div>
          )}

          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-4 shadow-xs">
            <div className="flex items-center justify-between text-rose-700">
              <span className="text-xs font-medium">{t.outOfStock}</span>
              <XCircle className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-rose-800">{summary.outOfStock}</p>
          </div>
        </div>

        {/* Controls Bar: Search, Filters, Hospital Rate Toggle, CSV Export */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
            </div>

            {/* Category & Status Selects */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Filter className="h-3.5 w-3.5" />
              </div>
              {categories.length > 1 && (
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setPage(1);
                }}
                aria-label={t.allCategories}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "all" ? t.allCategories : cat}
                  </option>
                ))}
              </select>
              )}

              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  setPage(1);
                }}
                aria-label={t.allStatus}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="all">{t.allStatus}</option>
                <option value="in_stock">{t.inStock}</option>
                <option value="low_stock">{t.lowStock}</option>
                <option value="out_of_stock">{t.outOfStock}</option>
              </select>

              <button
                type="button"
                onClick={handleExportCsv}
                className="no-print inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
              >
                <Download className="h-4 w-4" />
                <span>{t.exportCsv}</span>
              </button>
            </div>
          </div>

          <div className="no-print mt-3 flex gap-1 overflow-x-auto border-t border-slate-100 pt-3">
            {["", ...letters].map((value) => (
              <button
                key={value || "all"}
                type="button"
                aria-pressed={letter === value}
                onClick={() => {
                  setLetter(value);
                  setPage(1);
                }}
                className={`h-8 min-w-8 shrink-0 rounded-lg px-2 text-xs font-bold transition ${
                  letter === value ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-teal-100"
                }`}
              >
                {value || t.allLetters}
              </button>
            ))}
          </div>

          <p className="mt-2 text-right text-xs text-slate-500">
            {filteredItems.length} / {items.length}
          </p>
        </div>

        <div id="stock-list" className="scroll-mt-24" />

        {/* Desktop Table (md and up) */}
        <div className="mt-5 hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block print:block">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <th className="px-4 py-3.5">{t.colMedicine}</th>
                  <th className="px-4 py-3.5">{t.colPack}</th>
                  {has.batch && <th className="px-4 py-3.5">{t.colBatchExp}</th>}
                  {has.schedule && <th className="px-4 py-3.5">{t.colSchedule}</th>}
                  <th className="px-4 py-3.5">{t.colQty}</th>
                  {rateColumns.map((column) => (
                    <th key={column.key} className="px-4 py-3.5 text-right">
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={columnCount} className="px-4 py-12 text-center text-sm text-slate-500">
                      {t.noResults}
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item, index) => (
                    <tr
                      key={item.id}
                      className={`transition-colors hover:bg-slate-50/80 ${index < start || index >= end ? "hidden print:table-row" : ""}`}
                    >
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-slate-900">{item.brandName}</div>
                        {(item.genericName || item.manufacturer) && (
                          <div className="mt-0.5 text-xs text-slate-500">
                            {[item.genericName, item.manufacturer].filter(Boolean).join(" • ")}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{item.packSize || "—"}</td>
                      {has.batch && (
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-700">
                          <div>{item.batchNo || "—"}</div>
                          {item.expiryDate && <div className="mt-0.5 text-slate-500">Exp: {item.expiryDate}</div>}
                        </td>
                      )}
                      {has.schedule && (
                        <td className="px-4 py-2.5">
                          {item.schedule ? (
                            <span
                              className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${SCHEDULE_STYLES[item.schedule]}`}
                            >
                              {item.schedule}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      )}
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[item.status]}`}
                        >
                          <span>{statusLabel(item.status)}</span>
                          <span className="font-mono">({item.quantity})</span>
                        </span>
                      </td>
                      {rateColumns.map((column) => (
                        <td key={column.key} className="px-4 py-2.5 text-right font-mono text-slate-800">
                          {money(item[column.key])}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Cards (below md) */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 md:hidden print:hidden">
          {filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              {t.noResults}
            </div>
          ) : (
            filteredItems.slice(start, end).map((item) => (
              <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                <h3 className="font-bold text-slate-900">{item.brandName}</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {[
                    item.packSize && `${t.colPack}: ${item.packSize}`,
                    item.genericName,
                    item.manufacturer,
                    item.schedule && `Sch. ${item.schedule}`,
                    item.batchNo,
                    item.expiryDate && `Exp ${item.expiryDate}`,
                  ]
                    .filter(Boolean)
                    .join(" • ")}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${STATUS_STYLES[item.status]}`}>
                    {statusLabel(item.status)} ({item.quantity})
                  </span>
                  {rateColumns.map((column) => (
                    <span key={column.key} className="font-mono text-slate-700">
                      {column.label.replace(" (₹)", "")}: {money(item[column.key])}
                    </span>
                  ))}
                </div>
              </article>
            ))
          )}
        </div>

        <Pagination
          total={filteredItems.length}
          page={page}
          onChange={changePage}
          labels={
            locale === "hi"
              ? { previous: "पिछला", next: "अगला", page: "पृष्ठ" }
              : { previous: "Previous", next: "Next", page: "Page" }
          }
        />
      </div>
    </section>
  );
}
