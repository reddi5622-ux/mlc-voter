import Papa from "papaparse";
import * as XLSX from "xlsx";
import type { ParsedImportRow } from "@/types/portal";
import { buildRecordHash } from "@/lib/utils";

export interface ParseOptions {
  districtId: string;
  mandalId: string;
  defaultPsNumber: string;
  defaultPartNumber: string;
  existingHashes: Set<string>;
  enableOcr?: boolean;
  onProgress?: (message: string) => void;
}

export interface ParseResult {
  format: "csv" | "xlsx" | "xls" | "pdf";
  usedOcr: boolean;
  rows: ParsedImportRow[];
  rawTextPreview?: string;
}

function normalizeGender(val: unknown): "Male" | "Female" | "Other" | "Third Gender" | null {
  const s = String(val ?? "").trim().toLowerCase();
  if (!s) return null;
  if (s === "m" || s === "male" || s.startsWith("m/")) return "Male";
  if (s === "f" || s === "female" || s.startsWith("f/")) return "Female";
  if (s.includes("third")) return "Third Gender";
  if (s === "o" || s === "other") return "Other";
  return null;
}

function pickField(record: Record<string, unknown>, candidates: string[]): string {
  const keys = Object.keys(record);
  for (const candidate of candidates) {
    const exact = keys.find((k) => k.trim().toLowerCase() === candidate.toLowerCase());
    if (exact && record[exact] !== undefined && record[exact] !== null) {
      return String(record[exact]).trim();
    }
  }
  for (const candidate of candidates) {
    const partial = keys.find((k) => k.trim().toLowerCase().includes(candidate.toLowerCase()));
    if (partial && record[partial] !== undefined && record[partial] !== null) {
      return String(record[partial]).trim();
    }
  }
  return "";
}

function validateAndClassifyRows(
  rawRows: Record<string, unknown>[],
  opts: ParseOptions
): ParsedImportRow[] {
  const seenInBatch = new Set<string>();

  return rawRows.map((rec, index) => {
    const rowNumber = index + 1;
    const serialStr = pickField(rec, ["serial_number", "serial no", "sl no", "sl_no", "sno", "serial"]);
    const voterName = pickField(rec, ["voter_name", "name", "elector name", "elector_name", "full_name"]);
    const ageStr = pickField(rec, ["age", "voter_age"]);
    const genderStr = pickField(rec, ["gender", "sex"]);
    const houseNumber = pickField(rec, ["house_number", "house no", "hno", "door no", "door_no"]) || null;
    const psNumber = pickField(rec, ["ps_number", "ps no", "polling station no", "ps"]) || opts.defaultPsNumber;
    const partNumber = pickField(rec, ["part_number", "part no", "part"]) || opts.defaultPartNumber;

    const serialNumber = serialStr ? Number.parseInt(serialStr.replace(/[^0-9]/g, ""), 10) : NaN;
    const age = ageStr ? Number.parseInt(ageStr.replace(/[^0-9]/g, ""), 10) : null;
    const gender = normalizeGender(genderStr);

    const issues: string[] = [];
    if (!Number.isFinite(serialNumber) || serialNumber <= 0) {
      issues.push("Missing or invalid serial number");
    }
    if (!voterName || voterName.length < 2) {
      issues.push("Missing voter name");
    }
    if (age !== null && (!Number.isFinite(age) || age < 18 || age > 125)) {
      issues.push("Age must be between 18 and 125");
    }
    if (!psNumber) {
      issues.push("Missing Polling Station number");
    }
    if (!partNumber) {
      issues.push("Missing Part number");
    }

    const recordHash =
      Number.isFinite(serialNumber) && voterName
        ? buildRecordHash({
          districtId: opts.districtId,
          mandalId: opts.mandalId,
          psNumber,
          partNumber,
          serialNumber,
          voterName,
        })
        : `invalid-${rowNumber}`;

    let status: ParsedImportRow["status"] = "valid";
    if (issues.length > 0) {
      status = "invalid";
    } else if (opts.existingHashes.has(recordHash) || seenInBatch.has(recordHash)) {
      status = "duplicate";
      issues.push("Duplicate record detected (matches existing or batch hash)");
    } else {
      seenInBatch.add(recordHash);
    }

    return {
      rowNumber,
      serial_number: Number.isFinite(serialNumber) ? serialNumber : null,
      voter_name: voterName,
      age: age !== null && Number.isFinite(age) ? age : null,
      gender,
      house_number: houseNumber,
      part_number: partNumber,
      ps_number: psNumber,
      record_hash: recordHash,
      status,
      issues,
    };
  });
}

function parseElectoralTextLines(text: string): Record<string, unknown>[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const records: Record<string, unknown>[] = [];
  // Matches structured electoral roll lines like:
  // "12  Ramesh Kumar   34   Male   1-2-45" or "12 | Ramesh Kumar | 34 | Male | H.No 1-2-45"
  const linePattern =
    /^(\d{1,5})[\s|,;]+([A-Za-z.\s]{2,}?)[\s|,;]+(\d{2,3})[\s|,;]+(Male|Female|Other|Third Gender|M|F)[\s|,;]*(.*)$/i;

  for (const line of lines) {
    const match = line.match(linePattern);
    if (match) {
      records.push({
        serial_number: match[1],
        voter_name: match[2].trim(),
        age: match[3],
        gender: match[4],
        house_number: match[5]?.trim() || "",
      });
    }
  }
  return records;
}

async function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === "function") return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file as text"));
    reader.readAsText(file);
  });
}

async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === "function") return file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file as buffer"));
    reader.readAsArrayBuffer(file);
  });
}

export async function parseElectoralFile(
  file: File,
  opts: ParseOptions
): Promise<ParseResult> {
  const ext = file.name.split(".").pop()?.toLowerCase();

  if (ext === "csv") {
    opts.onProgress?.("Parsing CSV electoral records...");
    const text = await readFileAsText(file);
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: true,
    });
    return {
      format: "csv",
      usedOcr: false,
      rows: validateAndClassifyRows(parsed.data, opts),
    };
  }

  if (ext === "xlsx" || ext === "xls") {
    opts.onProgress?.("Reading Excel workbook...");
    const buffer = await readFileAsArrayBuffer(file);
    const wb = XLSX.read(buffer, { type: "array" });
    const firstSheet = wb.SheetNames[0];
    const sheet = wb.Sheets[firstSheet];
    const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
    return {
      format: ext,
      usedOcr: false,
      rows: validateAndClassifyRows(json, opts),
    };
  }

  if (ext === "pdf") {
    opts.onProgress?.("Extracting text from official PDF document...");
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url
    ).toString();

    const buffer = await readFileAsArrayBuffer(file);
    const doc = await pdfjs.getDocument({ data: buffer }).promise;

    let combinedText = "";
    const maxPages = Math.min(doc.numPages, 15);
    for (let p = 1; p <= maxPages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      combinedText += strings + "\n";
    }

    let usedOcr = false;
    let extractedRecords = parseElectoralTextLines(combinedText);

    if (extractedRecords.length === 0 && opts.enableOcr) {
      usedOcr = true;
      opts.onProgress?.("Scanned PDF detected — running local OCR (Tesseract)...");
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng");
      let ocrText = "";
      try {
        const ocrPages = Math.min(doc.numPages, 3);
        for (let p = 1; p <= ocrPages; p++) {
          opts.onProgress?.(`Running OCR on page ${p} of ${ocrPages}...`);
          const page = await doc.getPage(p);
          const viewport = page.getViewport({ scale: 1.75 });
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({ canvasContext: ctx, viewport }).promise;
          const result = await worker.recognize(canvas);
          ocrText += result.data.text + "\n";
        }
      } finally {
        await worker.terminate();
      }
      combinedText = ocrText;
      extractedRecords = parseElectoralTextLines(ocrText);
    }

    return {
      format: "pdf",
      usedOcr,
      rows: validateAndClassifyRows(extractedRecords, opts),
      rawTextPreview: combinedText.slice(0, 1200),
    };
  }

  throw new Error("Unsupported file format. Please upload PDF, CSV, XLSX, or XLS.");
}
