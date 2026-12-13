import { parseMstructDocument, createEmptyMetadata, serializeMstructDocument } from "../src/core/mstruct-document.js";
import { compileProfileDocument } from "../src/core/profile-document.js";
import { readProfileIdentity, MstructProfileError } from "../src/core/profile-schema.js";
import { parseMstructtimeDocument, mstructtimeTimestampKey } from "../src/core/mstructtime-document.js";
import { buildMstructtimeEventRows, buildMstructtimeStructuralNodes } from "../src/core/mstructtime-route.js";
import { documentErrorMessage, syntaxErrorMessage } from "../src/editor-i18n.js";

export function diagnostic(error, section) {
  const message = section === "document" ? documentErrorMessage : syntaxErrorMessage;
  return { ...error, section, message: { en: message(error, "en"), zh: message(error, "zh") } };
}

function bind(document, { manifest }, version) {
  const { formatVersion, profileId, bundleHash } = manifest;
  return { ...document, metadata: { ...document.metadata, mstructFormatVersion: String(formatVersion),
    mstructProfileId: profileId, mstructProfileHash: bundleHash, authoringAppVersion: version } };
}

export function createSource(title, main, profile, version) {
  return serializeMstructDocument(bind({ metadata: { ...createEmptyMetadata(), songName: title }, main }, profile, version));
}

// Bind only the in-memory compiler input. Reading never migrates the file.
export function analyze(text, profile, { main, exact } = {}) {
  const source = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const doc = main ? { ok: true, metadata: createEmptyMetadata(), main: source, comments: [] }
    : parseMstructDocument(source);
  if (!doc.ok || doc.legacy) {
    const errors = doc.legacy ? [{ code: "document-envelope", line: 1 }] : doc.errors;
    return { report: { ok: false, errors: errors.map(e => diagnostic(e, "document")), warnings: [] } };
  }
  const identity = readProfileIdentity(doc.metadata);
  if (!identity && exact) throw new MstructProfileError("profile-assignment-required");
  const { profileId, formatVersion, bundleHash } = profile.manifest;
  if (identity && (identity.profileId !== profileId || identity.formatVersion !== formatVersion ||
      (exact && identity.bundleHash !== bundleHash))) {
    throw new MstructProfileError("profile-identity-mismatch", identity);
  }
  const binding = main ? "fragment" : !identity ? "unbound" :
    identity.bundleHash === bundleHash ? "exact" : "compatible";
  const result = compileProfileDocument(bind(doc, profile, doc.metadata.authoringAppVersion), profile);
  const located = error => diagnostic(error, error.metadataDomain ? "metadata" : "main");
  const report = { binding, fileProfile: identity, ok: result.ok, errors: result.errors.map(located),
    warnings: result.warnings.map(located), summary: { measures: result.measures.length,
      events: result.measures.reduce((n, m) => m.slots.reduce((count, slot) => count + slot.events.length, n), 0) } };
  return { report, result };
}

export function chordDetails(parsed, special) {
  const { structure } = parsed;
  return { notes: structure.toNoteNames(["sharp9_as_flat10", ...(special ? [special] : [])]),
    midi: structure.toMidiNotes(), atoms: parsed.atoms };
}

const fraction = value => value && value.numerator + "/" + value.denominator;
const tokens = tags => tags.map(tag => tag.token);

export function inspect(result, range) {
  const selected = bar => !range || (bar >= range[0] && bar <= range[1]);
  const positions = new Map(buildMstructtimeStructuralNodes(result).map(n => [n.slot, n.position]));
  return result.measures.filter(m => selected(m.barNumber)).map(m => ({
    bar: m.barNumber, meter: m.timeSignatureLabel, duration: fraction(m.duration),
    source: result.source.slice(m.start, m.end),
    slots: m.slots.map(slot => ({
      offset: fraction(positions.get(slot)), duration: fraction(slot.duration),
      key: slot.events.length ? slot.events[0].tonalCenter : slot.tonalCenter,
      tags: tokens(slot.activeTags), forms: tokens(slot.activeForms),
      events: slot.events.map(e => ({
        source: result.source.slice(e.start, e.end), key: e.tonalCenter, chord: e.chord, roman: e.roman, symbol: e.symbol,
        ...(e.chordResult && chordDetails(e.chordResult, e.chordNoteNameSpecial)),
        ...(e.romanLayers && { layers: e.romanLayers.map(l => ({ key: l.tonalCenter, roman: l.roman })) }),
      })),
    })),
  }));
}

export function timeline(text, parent) {
  const doc = parseMstructtimeDocument(text);
  const errors = doc.errors.slice();
  const warnings = [];
  const summary = { entries: doc.entries.length, routeChecked: false };
  if (parent && doc.ok) {
    const route = buildMstructtimeEventRows(parent, doc.loop, doc.main);
    summary.routeChecked = true;
    errors.push(...route.errors);
    if (route.ok) {
      const rows = route.rows.slice(1);
      const keys = new Set(rows.map(r => r.key));
      summary.events = rows.length;
      summary.unset = rows.filter(r => r.milliseconds === null).length;
      summary.offRoute = doc.entries.filter(e => !keys.has(mstructtimeTimestampKey(e))).length;
      if (summary.unset) warnings.push({ code: "unset-timestamps", count: summary.unset });
      if (summary.offRoute) warnings.push({ code: "off-route-entries", count: summary.offRoute });
    }
  }
  return { ok: !errors.length, errors, warnings, summary };
}
