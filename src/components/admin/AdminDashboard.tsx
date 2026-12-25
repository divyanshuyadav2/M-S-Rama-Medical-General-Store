"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { CalendarCheck, Download, ExternalLink, LogOut, Pencil, Plus, Search, Trash2 } from "lucide-react";
import {
  ActionResult,
  logout,
  markStockUpdated,
  removeMedicine,
  setQuantity,
} from "@/app/admin/actions";
import { BilingualText, MedicineItem } from "@/data/storeData";
import { downloadCsv, toCsv, todayStamp } from "@/lib/csv";
import { medicineToSheetRow, sheetHeaders, STATUS_LABELS } from "@/lib/stockSheet";
import { pageBounds, Pagination } from "@/components/Pagination";
import { ImportSheet } from "./ImportSheet";
import { MedicineForm } from "./MedicineForm";

const STATUS_STYLE: Record<MedicineItem["status"], string> = {
  in_stock: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  low_stock: "bg-amber-50 text-amber-700 ring-amber-600/20",
  out_of_stock: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

/** Every field of the listed medicines, as an Excel-ready CSV that can be uploaded again. */
function downloadSheet(items: MedicineItem[], lastUpdate: string) {
  const rows = items.map(medicineToSheetRow);
  // The importer stops at the first empty row, so this footer is ignored on upload.
  rows.push([], ["Last weekly update", lastUpdate]);
  downloadCsv(`stock-sheet-${todayStamp()}.csv`, toCsv(sheetHeaders(), rows));
}

interface AdminDashboardProps {
  items: MedicineItem[];
  update: { lastUpdate: BilingualText; nextUpdate: BilingualText };
}

export function AdminDashboard({ items, update }: AdminDashboardProps) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<MedicineItem | "new" | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [item.id, item.brandName, item.genericName, item.manufacturer, item.batchNo].some((field) =>
        field.toLowerCase().includes(q)
      )
    );
  }, [items, query]);

  const { start, end } = pageBounds(filtered.length, page);

  function run(action: () => Promise<ActionResult>, success: string) {
    setMessage(null);
    startTransition(async () => {
      const result = await action();
      setMessage(result.ok ? { kind: "ok", text: success } : { kind: "error", text: result.error });
    });
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Stock admin</h1>
          <p className="text-sm text-slate-500">
            {items.length} medicines • Changes appear on the website immediately.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-4 w-4" /> View website
          </Link>
          <form action={logout}>
            <button className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </form>
        </div>
      </header>

      <section className="flex flex-col gap-4 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid gap-3 text-sm sm:grid-cols-2 sm:gap-8">
          <div>
            <p className="font-medium text-teal-800">Last weekly update</p>
            <p className="font-semibold text-slate-900">{update.lastUpdate.en}</p>
          </div>
          <div>
            <p className="font-medium text-teal-800">Next update due</p>
            <p className="font-semibold text-slate-900">{update.nextUpdate.en}</p>
          </div>
        </div>
        <button
          disabled={pending}
          onClick={() => run(markStockUpdated, "Weekly update date set to now.")}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          <CalendarCheck className="h-4 w-4" /> Mark this week&apos;s update as done
        </button>
      </section>

      {message && (
        <p
          role="status"
          className={`rounded-lg px-4 py-2 text-sm ${
            message.kind === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <label className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, salt, company or batch"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => downloadSheet(filtered, update.lastUpdate.en)}
            disabled={filtered.length === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {query.trim() ? `Download sheet (${filtered.length})` : "Download sheet"}
          </button>
          <ImportSheet onImported={(text) => setMessage({ kind: "ok", text })} />
          <button
            onClick={() => setEditing("new")}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" /> Add medicine
          </button>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-900">Upload stock from a sheet</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>
            <a href="/sample-stock-sheet.xlsx" download className="font-medium text-teal-700 underline hover:text-teal-900">
              Download the sample sheet
            </a>{" "}
            and fill one row per medicine. Only <strong>Brand Name</strong> and <strong>Quantity</strong> are required;
            Company, Pack Size, MRP, PTR and PTC are optional.
          </li>
          <li>
            Click <strong>Upload sheet</strong> and choose the file (.xlsx or .csv). You see every change before it is
            saved.
          </li>
          <li>
            The first upload adds every medicine. Later uploads update the quantity and prices of medicines with the
            same brand name and pack size, and add the new ones. Medicines missing from the sheet stay as they are.
          </li>
        </ol>
        <p className="mt-2 text-xs text-slate-500">
          Tip: <strong>Download sheet</strong> gives the current list in the same format, so you can edit it in Excel and
          upload it again. Quantities are in units (tablets, capsules, bottles). Use <strong>Add medicine</strong> to add
          or change one medicine by hand.
        </p>
      </section>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Medicine</th>
              <th className="px-4 py-3">Batch / Expiry</th>
              <th className="px-4 py-3">Quantity</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">MRP / PTR / PTC (₹)</th>
              <th className="px-4 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.slice(start, end).map((item) => (
              <tr key={item.id} className="align-top">
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900">{item.brandName}</p>
                  {item.genericName && <p className="text-xs text-slate-500">{item.genericName}</p>}
                  <p className="text-xs text-slate-400">
                    {[item.id, item.manufacturer, item.packSize && `Pack ${item.packSize}`, item.schedule && `Sch. ${item.schedule}`]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-700">
                  {item.batchNo || "—"}
                  <br />
                  {item.expiryDate || "—"}
                </td>
                <td className="px-4 py-3">
                  <QuantityInput
                    key={`${item.id}:${item.quantity}`}
                    item={item}
                    disabled={pending}
                    onSave={(value) =>
                      run(() => setQuantity(item.id, value), `${item.brandName}: quantity set to ${value}.`)
                    }
                  />
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${STATUS_STYLE[item.status]}`}
                  >
                    {STATUS_LABELS[item.status]}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs text-slate-700">
                  {[item.mrp, item.purchaseRate, item.saleRate].map((v) => v?.toFixed(2) ?? "—").join(" / ")}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button
                    onClick={() => setEditing(item)}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    aria-label={`Edit ${item.brandName}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    disabled={pending}
                    onClick={() => {
                      if (confirm(`Delete ${item.brandName} from the list?`)) {
                        run(() => removeMedicine(item.id), `${item.brandName} was deleted.`);
                      }
                    }}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                    aria-label={`Delete ${item.brandName}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  {items.length === 0
                    ? "No medicines yet. Upload a sheet or click Add medicine."
                    : "No medicines found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination total={filtered.length} page={page} onChange={setPage} />

      {editing && (
        <MedicineForm
          item={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setMessage({ kind: "ok", text });
          }}
        />
      )}
    </div>
  );
}

function QuantityInput({
  item,
  disabled,
  onSave,
}: {
  item: MedicineItem;
  disabled: boolean;
  onSave: (value: string) => void;
}) {
  const [value, setValue] = useState(String(item.quantity));
  const changed = value.trim() !== String(item.quantity);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (changed) onSave(value.trim());
      }}
      className="flex items-center gap-1.5"
    >
      <input
        type="number"
        min={0}
        step={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label={`${item.brandName} quantity`}
        className="w-20 rounded-md border border-slate-300 px-2 py-1 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
      />
      {changed && (
        <button
          disabled={disabled}
          className="rounded-md bg-teal-700 px-2 py-1 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          Save
        </button>
      )}
    </form>
  );
}
