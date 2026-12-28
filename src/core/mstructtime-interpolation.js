import { applyMetricModulationValue } from "./mstruct-tempo.js";
import { addExact, durationMilliseconds, exact, roundExactMilliseconds } from "./mstruct-timing.js";

// Only recorded rows anchor a span. START, the end of the recording and
// unmeasured omissions supply no timing evidence. Keep the editable rows intact.
export function interpolateTimelineRows(rows, route) {
  const estimates = new Map();
  let bpm = null;
  // With no absolute BPM an MM still gives a ratio. Its arbitrary reference
  // cancels out when scaling the span between two recorded timestamps.
  let relativeBpm = "1/4=60";
  let left = null;
  let pending = [];
  let written = exact(0n);
  let timed = exact(0n);
  let completeTempo = true;
  let nextRow = 1;
  for (const visit of route) {
    const row = rows[nextRow]?.routeIndex === visit.routeIndex ? rows[nextRow++] : null;
    if (row && row.milliseconds !== null) {
      const total = completeTempo ? timed : written;
      if (left && total.numerator > 0n) {
        const span = BigInt(row.milliseconds - left.milliseconds);
        for (const point of pending) {
          const position = completeTempo ? point.timed : point.written;
          const delta = roundExactMilliseconds(exact(
            span * position.numerator * total.denominator,
            position.denominator * total.numerator,
          ));
          if (delta !== null) estimates.set(point.number, left.milliseconds + delta);
        }
      }
      left = row;
      pending = [];
      written = timed = exact(0n);
      completeTempo = true;
    } else if (row && left) {
      pending.push({ number: row.number, written, timed });
    }
    if (visit.kind === "ellipsis") {
      left = null;
      pending = [];
      bpm = null;
      relativeBpm = "1/4=60";
      continue;
    }
    // Walk the timeline LOOP (including silent slots), not the score's repeat route.
    for (const part of visit.slot.durationParts) {
      for (const setting of part.settings) {
        if (setting.type === "BPM" || setting.type === "BPMHIDDEN") bpm = setting.value;
        if (setting.type === "MM") {
          bpm = applyMetricModulationValue(bpm, setting.value)?.bpm ?? null;
          relativeBpm = applyMetricModulationValue(relativeBpm, setting.value)?.bpm ?? null;
        }
      }
      if (!left) continue;
      const weight = durationMilliseconds(part.duration, relativeBpm ?? "1/4=60");
      written = addExact(written, weight);
      const duration = completeTempo && bpm && durationMilliseconds(part.duration, bpm);
      if (duration) timed = addExact(timed, duration);
      else completeTempo = false;
    }
  }
  return estimates;
}
