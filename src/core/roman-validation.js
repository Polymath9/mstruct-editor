import { makeError } from "./mstruct-diagnostics.js";
import { tonalReferencePitchClass } from "./tonal-reference.js";

const DEGREE_PITCHES = [0, 2, 4, 5, 7, 9, 11];
const ALTERATIONS = { "": 0, b: -1, bb: -2, "#": 1, x: 2 };
const NOTE_NAMES = ["C", "C#/Db", "D", "D#/Eb", "E", "F", "F#/Gb", "G", "G#/Ab", "A", "A#/Bb", "B"];
const AUGMENTED_SIXTH_MODES = new Set(["aug6", "aug6dim3"]);
const pitchClass = value => (value % 12 + 12) % 12;
const degreePitch = (tonic, item) => pitchClass(tonic + DEGREE_PITCHES[item.degree - 1] + ALTERATIONS[item.accidental]);

function seventhQualityMismatch(chord, roman, tonic) {
  if (!roman?.rootDegree || !chord || degreePitch(tonic, roman.rootDegree) !== chord.root) return null;
  // Use the resolved degrees after inversion and applied targets. A bass-relative
  // figure or a different root does not necessarily describe this chord's seventh.
  const sevenths = roman.items.filter(item => (item.degree - roman.rootDegree.degree + 7) % 7 === 6);
  if (sevenths.length !== 1) return null;
  const expected = degreePitch(tonic, sevenths[0]);
  const interval = pitchClass(expected - chord.root);
  if (![10, 11].includes(interval) || ![10, 11].includes(chord.semitones) || interval === chord.semitones) return null;
  return {
    expected: NOTE_NAMES[expected], actual: NOTE_NAMES[pitchClass(chord.root + chord.semitones)],
    expectedQuality: interval === 11 ? "major" : "minor",
    actualQuality: chord.semitones === 11 ? "major" : "minor",
  };
}

/** Standard figures and their general-figure equivalents, before any applied suffix. */
export function romanHasSeventhFigure(result) {
  if (result.figure?.addsSeventh) return true;
  const figures = result.generalFigure?.figures.map(item => (item.degree - 1) % 7 + 1)
    ?? [result.figure?.upper, result.figure?.lower].filter(Boolean).map(value => Number(String(value).match(/\d+/)?.[0]));
  const present = new Set(figures);
  return present.has(7) || present.has(6) && present.has(5)
    || present.has(4) && present.has(3) || present.has(4) && present.has(2);
}

// Resolve each pedal once, including when its first event has no chord.
function createPedalMatcher(globalTags) {
  const globals = globalTags.filter(tag => tag.pedalDegree);
  const pitches = new Map();
  return (slot, event) => {
    if (!globals.length && !slot.activeTags.length && !slot.tags.length) return [];
    const tags = [...globals, ...slot.activeTags, ...slot.tags].filter(tag => tag.pedalDegree);
    const tonic = tonalReferencePitchClass(event.tonalCenter);
    return tags.map(tag => {
      const key = tag.rangeId ?? tag;
      if (!pitches.has(key)) pitches.set(key, tonic === null ? null : degreePitch(tonic, tag.pedalDegree));
      return pitches.get(key);
    });
  };
}

export function collectRomanValidationWarnings(measures, source, globalTags = []) {
  const warnings = [];
  const pedalPitches = createPedalMatcher(globalTags);
  for (const measure of measures) for (const slot of measure.slots) for (const event of slot.events) {
    const pedals = pedalPitches(slot, event);
    const structure = event.chordResult?.structure;
    if (!structure) continue;
    const notes = structure.toMidiNotes();
    if (!notes.length || !notes.every(Number.isFinite)) continue;
    const actual = pitchClass(Math.min(...notes));
    const upper = !structure.isPolychord && pedals.includes(actual) ? structure.slashUpper : null;
    const bassSeventh = structure.isSlashChord && !structure.isPolychord ? structure.seventhAboveBass() : null;
    for (const layer of event.romanLayers ?? [event]) {
      const tonic = tonalReferencePitchClass(layer.tonalCenter ?? event.tonalCenter);
      if (tonic === null) continue;
      for (const field of ["roman", "romanAnnotation"]) {
        const result = layer[`${field}Result`];
        if (!result) continue;
        const start = layer[`${field}Start`] ?? layer.start;
        const end = layer[`${field}End`] ?? start + result.source.length;
        const bass = result.structure?.items[0];
        const expected = bass ? degreePitch(tonic, bass) : null;
        // Use a complete reading. The pedal cannot supply a seventh to the upper chord.
        const useUpper = upper && expected === upper.bass && expected !== actual;
        // Augmented-sixth symbols define their own harmony: an enharmonic
        // seventh in the chord spelling does not require ordinary 7/65/43/42.
        if (!structure.isPolychord && !AUGMENTED_SIXTH_MODES.has(result.noteNameSpecial)) {
          const hasFigure = romanHasSeventhFigure(result);
          const root = result.structure?.rootDegree;
          const fromBass = bassSeventh && root && degreePitch(tonic, root) === actual;
          const hasSeventh = useUpper ? upper.hasSeventh : Boolean(fromBass || structure.hasSeventh);
          const seventh = useUpper ? upper.seventh : fromBass ? bassSeventh : structure.seventhAboveRoot();
          const mismatch = hasFigure ? seventhQualityMismatch(seventh, result.structure, tonic) : null;
          if (hasSeventh !== hasFigure || mismatch) {
            const romanCode = mismatch ? "seventh-quality-mismatch"
              : hasSeventh ? "seventh-figure-missing" : "seventh-figure-unexpected";
            makeError(warnings, source, `roman-${romanCode}`, start, end, {
              severity: "warning", domain: "roman", romanCode, romanValidation: true,
              details: { chord: event.chord, roman: result.source, ...mismatch },
            });
          }
        }
        if (!bass || expected === actual || useUpper) continue;
        makeError(warnings, source, "roman-bass-mismatch", start, end, {
          severity: "warning", domain: "roman", romanCode: "bass-mismatch", romanValidation: true,
          details: { tonalCenter: layer.tonalCenter ?? event.tonalCenter, roman: result.source,
            expected: NOTE_NAMES[expected], chord: event.chord, actual: NOTE_NAMES[actual] },
        });
      }
    }
  }
  return warnings;
}
