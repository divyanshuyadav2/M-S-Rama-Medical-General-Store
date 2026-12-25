/**
 * Reads the first sheet of an uploaded .xlsx or .csv file into rows of text cells,
 * in the browser. .xlsx is a zip of XML files: it is unzipped with the built-in
 * DecompressionStream and read with DOMParser, so no spreadsheet library is needed.
 */

export async function readSpreadsheet(file: File): Promise<string[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".csv")) return parseCsv(await file.text());

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength));
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // "PK"
  if (name.endsWith(".xlsx") && isZip) return readXlsx(buffer);
  if (name.endsWith(".xls")) {
    throw new Error('Old .xls files are not supported. In Excel use "Save As" → "Excel Workbook (.xlsx)" or "CSV".');
  }
  throw new Error("Choose an .xlsx or .csv file.");
}

// ---------------------------------------------------------------------------
// CSV (RFC 4180: quoted cells may contain commas, quotes and line breaks)

export function parseCsv(text: string): string[][] {
  const input = text.replace(/^﻿/, "");
  // Excel uses ";" in locales where "," is the decimal separator.
  const firstLine = input.slice(0, input.search(/\r?\n|$/));
  const delimiter = firstLine.split(";").length > firstLine.split(",").length ? ";" : ",";

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

// ---------------------------------------------------------------------------
// XLSX

async function readXlsx(buffer: ArrayBuffer): Promise<string[][]> {
  const zip = readZipDirectory(buffer);
  const xml = async (path: string) => {
    const text = await zip.read(path);
    return text === null ? null : new DOMParser().parseFromString(text, "application/xml");
  };
  const all = (doc: Document | Element, tag: string) => Array.from(doc.getElementsByTagNameNS("*", tag));

  const sheetPath = await firstSheetPath(xml, all);
  const sheet = await xml(sheetPath);
  if (!sheet) throw new Error("This .xlsx file has no worksheet.");

  const sharedDoc = await xml("xl/sharedStrings.xml");
  const shared = sharedDoc
    ? all(sharedDoc, "si").map((si) => all(si, "t").map((t) => t.textContent ?? "").join(""))
    : [];

  const rows: string[][] = [];
  for (const rowEl of all(sheet, "row")) {
    const rowIndex = Number(rowEl.getAttribute("r") ?? rows.length + 1) - 1;
    const cells: string[] = [];
    for (const c of all(rowEl, "c")) {
      const col = columnIndex(c.getAttribute("r")) ?? cells.length;
      const type = c.getAttribute("t");
      const v = all(c, "v")[0]?.textContent ?? "";
      let value: string;
      if (type === "s") value = shared[Number(v)] ?? "";
      else if (type === "inlineStr") value = all(c, "t").map((t) => t.textContent ?? "").join("");
      else if (type === "b") value = v === "1" ? "TRUE" : "FALSE";
      else value = v; // numbers (dates are day counts, read as such by the importer), str, e
      while (cells.length < col) cells.push("");
      cells[col] = value;
    }
    while (rows.length < rowIndex) rows.push([]);
    rows[rowIndex] = cells;
  }
  return rows;
}

async function firstSheetPath(
  xml: (path: string) => Promise<Document | null>,
  all: (doc: Document | Element, tag: string) => Element[]
): Promise<string> {
  const workbook = await xml("xl/workbook.xml");
  const rels = await xml("xl/_rels/workbook.xml.rels");
  const firstSheet = workbook ? all(workbook, "sheet")[0] : undefined;
  const relId =
    firstSheet?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") ??
    firstSheet?.getAttribute("r:id");
  const target = rels && relId ? all(rels, "Relationship").find((r) => r.getAttribute("Id") === relId) : undefined;
  const path = target?.getAttribute("Target");
  if (!path) return "xl/worksheets/sheet1.xml";
  return path.startsWith("/") ? path.slice(1) : `xl/${path}`;
}

/** "BC12" → 54 (zero-based column). */
function columnIndex(ref: string | null): number | null {
  const letters = ref?.match(/^[A-Z]+/)?.[0];
  if (!letters) return null;
  return [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
}

// ---------------------------------------------------------------------------
// Minimal zip reader (stored and deflated entries, which is all .xlsx uses)

function readZipDirectory(buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const notXlsx = () => new Error("This file is not a valid .xlsx workbook.");

  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw notXlsx();

  const entries = new Map<string, { method: number; size: number; offset: number }>();
  const decoder = new TextDecoder();
  let p = view.getUint32(end + 16, true);
  const count = view.getUint16(end + 10, true);
  for (let n = 0; n < count; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) throw notXlsx();
    const method = view.getUint16(p + 10, true);
    const size = view.getUint32(p + 20, true);
    const nameLength = view.getUint16(p + 28, true);
    const extraLength = view.getUint16(p + 30, true);
    const commentLength = view.getUint16(p + 32, true);
    const offset = view.getUint32(p + 42, true);
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLength));
    entries.set(name, { method, size, offset });
    p += 46 + nameLength + extraLength + commentLength;
  }

  return {
    async read(path: string): Promise<string | null> {
      const entry = entries.get(path);
      if (!entry) return null;
      const local = entry.offset;
      if (view.getUint32(local, true) !== 0x04034b50) throw notXlsx();
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = bytes.slice(start, start + entry.size);
      if (entry.method === 0) return decoder.decode(data);
      if (entry.method !== 8) throw notXlsx();
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Response(stream).text();
    },
  };
}
