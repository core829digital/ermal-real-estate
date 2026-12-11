/**
 * CSV per Excel italiano: separatore ";" e BOM UTF-8.
 * Le celle che iniziano con = + - @ (o tab/CR) vengono neutralizzate con un apostrofo:
 * impedisce l'esecuzione di formule quando il file viene aperto (CSV injection).
 */
export type Cell = string | number | null | undefined;

function cell(v: Cell): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return Number.isFinite(v) ? String(v).replace(".", ",") : "";
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function toCsv(header: string[], rows: Cell[][]): string {
  return "﻿" + [header.map(cell), ...rows.map((r) => r.map(cell))].map((r) => r.join(";")).join("\r\n") + "\r\n";
}

export function csvResponse(filename: string, body: string): Response {
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

export const euros = (cents: number) => Math.round(cents) / 100;
