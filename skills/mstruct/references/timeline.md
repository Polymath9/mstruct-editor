# MStructTime

A timeline is specific to a recording. Keep the original .mstructtime and its parent
analysis intact. Check the timeline alone for syntax and metadata. Add the parent
analysis to check route and chronological order.
Use short divisions throughout MAIN, including the first slot and changes of
duration. Write `{BN:1}{TS:4/4}{1/4}[0,1],[500,1]` for two quarter-note starts.
Older `{D:1/4}` input remains valid. Keep LOOP coordinates as plain fractions.

```text
mstruct timeline check take.mstructtime --analysis piece.mstruct
```

- Only `summary.routeChecked: true` means the parent route was checked. Inspect the
  parent's warnings too. `unset` counts route events without times. `offRoute` counts
  entries outside this route, including preserved entries. Check the recording and
  version before changing either. Validation does not prove audio alignment.
- METADATA includes name, performer and music length. Non-ASCII names require their
  romanizations. Never invent recording information.
- LOOP uses explicit source bar, slot **end** fraction, pass, target bar, target
  **start** beat label. `2,4/4,1,1,1/4;` jumps at the end of bar 2 on pass 1 to
  the first quarter of bar 1. `2,4/4,2,end;` ends on the second pass.
- MAIN uses `[milliseconds,pass]`. A blank time `[,1]` is unset. This illustrative
  [timeline](../examples/take.mstructtime) matches [the two written bars](../examples/cadence.txt).
  Its synthetic times are for testing only.
