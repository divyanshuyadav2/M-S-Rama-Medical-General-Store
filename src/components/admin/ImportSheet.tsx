"use client";

import { useRef, useState, useTransition } from "react";
import { FileUp, X } from "lucide-react";
import { ImportPreview, importStock } from "@/app/admin/actions";
import { readSpreadsheet } from "@/lib/readSpreadsheet";
import { SheetRecord, tableToRecords } from "@/lib/stockSheet";

type Stage =
  | { kind: "idle" }
  | {
      kind: "preview";
      fileName: string;
      records: SheetRecord[];
      preview: ImportPreview;
    }
  | { kind: "problems"; fileName: string; error: string; problems: string[] };

/** "Upload sheet" button: reads an .xlsx/.csv, shows what will change, then saves it. */
export function ImportSheet({ onImported }: { onImported: (message: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage>({ kind: "idle" });
  const [markUpdated, setMarkUpdated] = useState(true);
  const [pending, startTransition] = useTransition();

  function close() {
    setStage({ kind: "idle" });
  }

  function check(file: File) {
    startTransition(async () => {
      const fail = (error: string, problems: string[] = []) =>
        setStage({ kind: "problems", fileName: file.name, error, problems });
      let table: string[][];
      try {
        table = await readSpreadsheet(file);
      } catch (error) {
        return fail(error instanceof Error ? error.message : "Could not read this file.");
      }
      const parsed = tableToRecords(table);
      if ("error" in parsed) return fail(parsed.error);
      const result = await importStock(parsed.records, { apply: false, markUpdated: false });
      if (!result.ok) return fail(result.error, result.problems);
      setStage({
        kind: "preview",
        fileName: file.name,
        records: parsed.records,
        preview: result.preview,
      });
    });
  }

  function save(records: SheetRecord[]) {
    startTransition(async () => {
      const result = await importStock(records, { apply: true, markUpdated });
      if (!result.ok) {
        setStage({ kind: "problems", fileName: "", error: result.error, problems: result.problems ?? [] });
        return;
      }
      const { changes, additions } = result.preview;
      close();
      onImported(
        `Sheet saved: ${changes.length} updated, ${additions.length} added` +
          (markUpdated ? ", weekly update date set to now." : ".")
      );
    });
  }

  const total = stage.kind === "preview" ? stage.preview.changes.length + stage.preview.additions.length : 0;

  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".xlsx,.csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) check(file);
        }}
      />
      <button
        onClick={() => input.current?.click()}
        disabled={pending}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        <FileUp className="h-4 w-4" /> {pending && stage.kind === "idle" ? "Reading sheet…" : "Upload sheet"}
      </button>

      {stage.kind !== "idle" && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-title"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="import-title" className="text-lg font-bold text-slate-900">
                  {stage.kind !== "preview" ? "The sheet could not be used" : "Check the changes"}
                </h2>
                {stage.fileName && <p className="text-xs text-slate-500">{stage.fileName}</p>}
              </div>
              <button onClick={close} className="rounded-md p-1 text-slate-500 hover:bg-slate-100" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>

            {stage.kind === "problems" && (
              <div className="mt-4 space-y-3 text-sm">
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-rose-700">{stage.error}</p>
                {stage.problems.length > 0 && (
                  <ul className="max-h-72 list-disc space-y-1 overflow-y-auto pl-5 text-slate-700">
                    {stage.problems.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {stage.kind === "preview" && (
              <div className="mt-4 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Count label="To update" value={stage.preview.changes.length} />
                  <Count label="To add" value={stage.preview.additions.length} />
                  <Count label="Unchanged" value={stage.preview.unchanged} />
                  <Count label="Not in sheet" value={stage.preview.notInSheet} />
                </div>

                {total === 0 ? (
                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-slate-600">
                    The sheet matches the current list. There is nothing to save.
                  </p>
                ) : (
                  <ul className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-3 text-slate-700">
                    {stage.preview.changes.map((line) => (
                      <li key={line}>
                        <span className="font-semibold text-sky-700">Update</span> {line}
                      </li>
                    ))}
                    {stage.preview.additions.map((line, i) => (
                      <li key={`${line}-${i}`}>
                        <span className="font-semibold text-emerald-700">Add</span> {line}
                      </li>
                    ))}
                  </ul>
                )}

                {stage.preview.notInSheet > 0 && (
                  <p className="text-xs text-slate-500">
                    Medicines that are not in the sheet stay as they are. Delete them from the table if needed.
                  </p>
                )}

                <label className="flex items-center gap-2 text-slate-700">
                  <input
                    type="checkbox"
                    checked={markUpdated}
                    onChange={(e) => setMarkUpdated(e.target.checked)}
                    className="h-4 w-4 accent-teal-700"
                  />
                  Also set the weekly update date to now
                </label>
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={close}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {stage.kind === "preview" ? "Cancel" : "Close"}
              </button>
              {stage.kind === "preview" && (total > 0 || markUpdated) && (
                <button
                  onClick={() => save(stage.records)}
                  disabled={pending}
                  className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {pending ? "Saving…" : total > 0 ? `Save ${total} change${total === 1 ? "" : "s"}` : "Save"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-lg font-bold text-slate-900">{value}</p>
    </div>
  );
}
