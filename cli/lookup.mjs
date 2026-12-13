import { parseTagCsvRows } from "../src/core/tag-config.js";
import { parseChordSymbol, ChordSyntaxError } from "../src/core/chord-symbol.js";
import { parseRomanSymbol, RomanSyntaxError } from "../src/core/roman-symbol.js";
import { parseTonalReference } from "../src/core/tonal-reference.js";
import { parseProfileConfig } from "../src/core/profile-config.js";
import { chordDetails, diagnostic } from "./analysis.mjs";

function symbolDiagnostic(domain, { code, details, start, end }) {
  return diagnostic({ domain, code: domain + "-" + code, [domain + "Code"]: code, details,
    start, end, line: 1, column: start + 1 }, "symbol");
}

export function symbol(domain, source, key, profile) {
  const config = parseProfileConfig(profile.files);
  try {
    if (domain === "chord") return { source, ...chordDetails(parseChordSymbol(source, config)) };
    const reference = parseTonalReference(key);
    if (!reference) return { ok: false, errors: [{ code: "invalid-key", key }] };
    const result = parseRomanSymbol(source, { config: config.romanConfig, tonalMode: reference.mode });
    return { source, key, rootDegree: result.structure?.rootValue ?? null, degrees: result.structure?.values ?? null,
      applied: result.applied.map(entry => entry.roman), figure: result.figure?.token, atoms: result.atoms,
      warnings: result.warnings.map(w => symbolDiagnostic(domain, w)) };
  } catch (error) {
    if (!(error instanceof ChordSyntaxError || error instanceof RomanSyntaxError)) throw error;
    return { ok: false, errors: [symbolDiagnostic(domain, error)] };
  }
}

export function lookup(profile, tagsOnly, category, query, offset) {
  const tables = Object.keys(profile.files).filter(name => !tagsOnly || name.endsWith("tags.csv"));
  if (!tagsOnly && !category && !query) return { tables };
  const selected = tables.filter(name => !category || [name, name.slice(0, -4), name.replace(/-tags\.csv$/, "")].includes(category));
  if (!selected.length) return { ok: false, errors: [{ code: "unknown-table", tables }] };
  const rows = [];
  for (const table of selected) {
    const [header, ...records] = parseTagCsvRows(profile.files[table]);
    for (const record of records) {
      if (query && !record.some(value => value.toLowerCase().includes(query.toLowerCase()))) continue;
      rows.push({ table, ...Object.fromEntries(header.map((name, i) => [name, record[i]])) });
    }
  }
  return { total: rows.length, offset, rows: rows.slice(offset, offset + 30) };
}
