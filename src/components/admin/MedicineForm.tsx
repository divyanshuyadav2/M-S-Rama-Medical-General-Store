"use client";

import { useState, useTransition } from "react";
import { X } from "lucide-react";
import { saveMedicine } from "@/app/admin/actions";
import {
  MEDICINE_CATEGORIES,
  MedicineItem,
  SCHEDULE_TYPES,
} from "@/data/storeData";

interface MedicineFormProps {
  /** null adds a new medicine. */
  item: MedicineItem | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";

export function MedicineForm({ item, onClose, onSaved }: MedicineFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await saveMedicine(formData);
      if (result.ok) {
        onSaved(`${formData.get("brandName")} was ${item ? "updated" : "added"}.`);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="medicine-form-title"
    >
      {/* onSubmit, not action: a form action resets the fields, which would wipe them on an error. */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(new FormData(e.currentTarget));
        }}
        className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="medicine-form-title" className="text-lg font-bold text-slate-900">
            {item ? `Edit: ${item.brandName}` : "Add medicine"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {item && <input type="hidden" name="id" value={item.id} />}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Brand name" name="brandName" required defaultValue={item?.brandName} />
          <Field label="Manufacturer" name="manufacturer" defaultValue={item?.manufacturer} />
          <Field
            className="sm:col-span-2"
            label="Generic name / salt"
            name="genericName"
            defaultValue={item?.genericName}
          />
          <label className="text-sm font-medium text-slate-700">
            Category
            <select name="category" defaultValue={item?.category ?? ""} className={inputClass}>
              <option value="">Not recorded</option>
              {MEDICINE_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Schedule
            <select name="schedule" defaultValue={item?.schedule ?? ""} className={inputClass}>
              <option value="">Not recorded</option>
              {SCHEDULE_TYPES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <Field label="Pack size" name="packSize" defaultValue={item?.packSize} placeholder="10" />
          <Field label="Batch no." name="batchNo" defaultValue={item?.batchNo} />
          <Field
            label="Expiry (MM/YYYY)"
            name="expiryDate"
            defaultValue={item?.expiryDate}
            placeholder="11/2028"
            pattern="(0[1-9]|1[0-2])/[0-9]{4}"
          />
          <Field label="Quantity (units)" name="quantity" required type="number" step="1" defaultValue={item?.quantity} />
          <label className="text-sm font-medium text-slate-700">
            Status
            <select name="status" defaultValue={item?.status ?? "in_stock"} className={inputClass}>
              <option value="in_stock">In stock</option>
              <option value="low_stock">Low stock</option>
              <option value="out_of_stock">Out of stock</option>
            </select>
            <span className="mt-1 block text-xs font-normal text-slate-500">
              Quantity 0 is always &quot;Out of stock&quot;. Above 0 it is &quot;In stock&quot; or &quot;Low stock&quot;.
            </span>
          </label>
          <div className="grid grid-cols-3 gap-3 sm:col-span-2">
            <Field label="MRP ₹" name="mrp" type="number" step="0.01" defaultValue={item?.mrp ?? ""} />
            <Field label="PTR ₹" name="purchaseRate" type="number" step="0.01" defaultValue={item?.purchaseRate ?? ""} />
            <Field label="PTC ₹" name="saleRate" type="number" step="0.01" defaultValue={item?.saleRate ?? ""} />
          </div>
        </div>

        {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  name,
  defaultValue,
  className,
  type = "text",
  ...rest
}: {
  label: string;
  name: string;
  defaultValue?: string | number;
  className?: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  step?: string;
  pattern?: string;
}) {
  return (
    <label className={`text-sm font-medium text-slate-700 ${className ?? ""}`}>
      {label}
      <input
        name={name}
        type={type}
        min={type === "number" ? 0 : undefined}
        defaultValue={defaultValue}
        className={inputClass}
        {...rest}
      />
    </label>
  );
}
