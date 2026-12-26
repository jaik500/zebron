/* eslint-disable max-len */
/**
 * The files of an organization's data export (phase 4 of
 * docs/DATA-TENANCY-PLAN.md): one JSON file with every document, a CSV
 * file per kind of record, and a README. Pure functions (no Firebase), so
 * they are tested in tests/unit/organization-data-export.test.ts; the
 * reading, zipping and storing are in organization-data-export.ts.
 */

/** Byte order mark: lets Excel read the CSV as UTF-8. */
const BOM = String.fromCharCode(0xfeff);

/** A document read from the organization's database. */
export interface ExportedDocument {
  /** Full path, for example tenants/org_1/stores/s1/sales/abc. */
  path: string;
  data: Record<string, unknown>;
}

/** What the export covers, for the README and the JSON file. */
export interface ExportInfo {
  application: string;
  organizationId: string;
  organizationName: string;
  databaseId: string;
  createdAt: string;
  /** Photos in the zip, and the paths of those that did not fit. */
  photos?: number;
  photosLeftOut?: string[];
}

/**
 * A Firestore value made plain for JSON and CSV: timestamps become ISO
 * dates, document references their path, bytes base64; everything else is
 * kept.
 *
 * @param {unknown} value The value.
 * @return {unknown} The plain value.
 */
export function plainValue(value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return value.map(plainValue);
  if (typeof value !== "object") return value;
  const object = value as Record<string, unknown>;
  if (typeof object.toDate === "function") {
    return (object.toDate as () => Date)().toISOString();
  }
  if (value instanceof Date) return value.toISOString();
  if (typeof object.path === "string" && "firestore" in object) {
    return object.path;
  }
  if (typeof object.latitude === "number" &&
    typeof object.longitude === "number" &&
    Object.keys(object).length <= 2) {
    return {latitude: object.latitude, longitude: object.longitude};
  }
  if (value instanceof Uint8Array) {
    return Buffer.from(value).toString("base64");
  }
  const plain: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(object)) {
    plain[key] = plainValue(item);
  }
  return plain;
}

/**
 * One CSV cell. Text starting with = + - @ gets a leading apostrophe so
 * spreadsheets do not run it as a formula.
 *
 * @param {unknown} value The plain value.
 * @return {string} The cell, quoted when needed.
 */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let text = typeof value === "object" ? JSON.stringify(value) : String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, "\"\"")}"` : text;
}

/**
 * Nested objects as dotted columns (totals.total); arrays stay one JSON
 * cell (a sale's lines).
 *
 * @param {Record<string, unknown>} data The plain document.
 * @param {string} prefix The column prefix.
 * @return {Record<string, unknown>} The flat row.
 */
export function flatten(
  data: Record<string, unknown>,
  prefix = "",
): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    const column = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      Object.assign(row, flatten(value as Record<string, unknown>, column));
    } else {
      row[column] = value;
    }
  }
  return row;
}

/**
 * Rows as CSV: the given first columns, then every other column in
 * alphabetical order. Lines end with CRLF and the file starts with a byte
 * order mark, so Excel reads accents (é, à) correctly.
 *
 * @param {Record<string, unknown>[]} rows The flat rows.
 * @param {string[]} first The columns to put first.
 * @return {string} The CSV text.
 */
export function toCsv(
  rows: Record<string, unknown>[],
  first: string[] = [],
): string {
  const others = new Set<string>();
  for (const row of rows) {
    for (const column of Object.keys(row)) {
      if (!first.includes(column)) others.add(column);
    }
  }
  const columns = [...first, ...[...others].sort()];
  const lines = [columns.map(csvCell).join(",")];
  for (const row of rows) {
    lines.push(columns.map((column) => csvCell(row[column])).join(","));
  }
  return `${BOM}${lines.join("\r\n")}\r\n`;
}

/**
 * Where a document sits: its kind (the collection it is in), its id, and
 * the store it belongs to when the path has one.
 *
 * @param {string} path The document path.
 * @return {{kind: string, id: string, store: string}} Its place.
 */
export function placeOf(path: string): {kind: string; id: string; store: string} {
  const parts = path.split("/");
  const storeAt = parts.indexOf("stores");
  return {
    kind: parts[parts.length - 2] ?? "",
    id: parts[parts.length - 1] ?? "",
    store: storeAt >= 0 && parts.length > storeAt + 1 ? parts[storeAt + 1] : "",
  };
}

/**
 * Every file of the export, by name. The documents' kinds become file
 * names (sales.csv, products.csv…); the organization's own directory
 * document (tenants/{id}) is "tenants".
 *
 * @param {ExportedDocument[]} documents The documents read.
 * @param {ExportInfo} info What the export covers.
 * @return {Record<string, string>} File name → content.
 */
export function exportFiles(
  documents: ExportedDocument[],
  info: ExportInfo,
): Record<string, string> {
  const plain = documents.map((document) => ({
    path: document.path,
    data: plainValue(document.data) as Record<string, unknown>,
  }));
  const files: Record<string, string> = {};
  const byKind = new Map<string, Record<string, unknown>[]>();

  for (const document of plain) {
    const place = placeOf(document.path);
    const rows = byKind.get(place.kind) ?? [];
    rows.push({id: place.id, store: place.store, ...flatten(document.data), path: document.path});
    byKind.set(place.kind, rows);
  }

  const counts: Record<string, number> = {};
  for (const [kind, rows] of [...byKind.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const safe = kind.replace(/[^A-Za-z0-9_-]/g, "_") || "records";
    files[`${info.application}/${safe}.csv`] = toCsv(rows, ["id", "store"]);
    counts[kind] = rows.length;
  }

  files[`${info.application}/all-data.json`] = JSON.stringify(
    {...info, counts, documents: plain},
    null,
    2,
  );
  files["README.txt"] = readme(info, counts);
  return files;
}

/**
 * The README of the export, in English and French.
 *
 * @param {ExportInfo} info What the export covers.
 * @param {Record<string, number>} counts Documents per kind.
 * @return {string} The text.
 */
function readme(info: ExportInfo, counts: Record<string, number>): string {
  const lines = Object.entries(counts).map(([kind, count]) => `  ${kind}: ${count}`);
  return [
    "Zebron data export / Export des données Zebron",
    "",
    `Organization / Organisation: ${info.organizationName} (${info.organizationId})`,
    `Application: ${info.application}`,
    `Database / Base de données: ${info.databaseId}`,
    `Created / Créé le: ${info.createdAt}`,
    "",
    "Records / Enregistrements:",
    ...lines,
    "",
    `${info.application}/all-data.json: every record, with its path, as stored.`,
    "  Tous les enregistrements, avec leur chemin, tels qu'ils sont stockés.",
    `${info.application}/<kind>.csv: one file per kind of record, for a spreadsheet.`,
    "  Nested values are columns (totals.total); lists (a sale's lines) are JSON.",
    "  Un fichier par type d'enregistrement, pour un tableur. Les valeurs",
    "  imbriquées sont des colonnes (totals.total) ; les listes (lignes d'une",
    "  vente) sont en JSON.",
    ...(info.application === "assets-inventory" ? inventoryNotes(info) : [
      "Zebron POS amounts are whole FCFA, VAT included (1500 = 1 500 FCFA).",
      "Les montants de Zebron POS sont en FCFA entiers, TVA comprise (1500 = 1 500 FCFA).",
    ]),
    ...photoNotes(info),
    "",
    "This file contains personal data (staff, customers). Keep it safe.",
    "Ce fichier contient des données personnelles (personnel, clients). Conservez-le en lieu sûr.",
    "",
  ].join("\r\n");
}

/** What to know about the Assets & Inventory files. */
function inventoryNotes(info: ExportInfo): string[] {
  return [
    "cis.csv: equipment and other items; events.csv: their history; items.csv: the catalogue;",
    "stores.csv: the locations; relationships.csv: the links; prices.csv: supplier prices.",
    "  cis.csv : équipements et autres éléments ; events.csv : leur historique ; items.csv : le",
    "  catalogue ; stores.csv : les lieux ; relationships.csv : les liens ; prices.csv : prix des fournisseurs.",
    "Sales and tills are Zebron POS data, exported on their own.",
    "Les ventes et les caisses sont des données de Zebron POS, exportées à part.",
    `Photos of items / des éléments : ${info.application}/photos/`,
  ];
}

/** Where the pictures are, and those that did not fit. */
function photoNotes(info: ExportInfo): string[] {
  const left = info.photosLeftOut ?? [];
  if (!info.photos && !left.length) return [];
  return [
    `Pictures of products / des produits : ${info.application}/product-pictures/`,
    `Pictures and photos in this file / Images et photos dans ce fichier : ${info.photos ?? 0}`,
    ...(left.length ? [
      `Photos left out, the file would be too large; ask Zebron for them (${left.length}) /`,
      `Photos non incluses, le fichier serait trop gros ; demandez-les à Zebron (${left.length}) :`,
      ...left.map((path) => `  ${path}`),
    ] : []),
  ];
}
