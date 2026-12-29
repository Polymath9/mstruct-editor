# Writing a document

Draft raw MAIN in a UTF-8 text file. [A two-bar example](../examples/cadence.txt) is ready
for `new --from`. The CLI supplies METADATA, MAIN and COMMENT envelopes and profile fields.
Never type a rule hash or guess a recording length. The default is non-stable tempo.

```text
{BN:1}{TS:4/4}{1/4}{TC:C}C|I,Dm/F|ii6,G7|V7,C|I;
{1/2}G7|V7,C|I;
```

- At the beginning give bar number BN, meter TS and the division explicitly. A pickup
  uses BN 0 and is shorter than a full metered bar. Use `{TS:adlib}` for genuinely free meter.
- Always put the duration alone in braces, including after a restart. Use `{1/4}`
  for a quarter, `{3/8}` for a dotted quarter and `{1}` for a whole note.
  The division persists across bars until changed. Newlines are whitespace.
  A comma ends a slot, a semicolon ends the last slot and bar. Empty slots extend time
  (`C|I,,,;` fills a 4/4 bar at quarter division). Bar numbering advances automatically.
- Write `chord|Roman`, `chord|` or `|Roman`. A bare `X` is a placeholder, `0` a rest,
  `-` a continuation and `N.C.` no chord. Distinguish missing evidence from silence.
- Establish tonal center before Roman analysis. `{TC:C}` = C major, `{TC:c}` = C minor.
  `{TC:None}` disables Roman analysis until a center returns. A TC change affects following
  events. Use `{BPM:1/4=120}` only if known. Use `{BPMhidden:1/4=120}` for
  timing corrections. Display text such as `{TEMPO:Free time}` is always English.
  Comments can be in any requested language.
- Use `...` for an intentional omission. Restart with explicit BN, and state TS, division and
  TC when starting a new independent excerpt. Do not collapse omitted music into a continuous bar count.
- For an existing file preserve everything outside the requested scope. In particular
  keep `METADATA: … END_METADATA`, `MAIN: … END_MAIN` and optional
  `COMMENT: … END_COMMENT` intact. Verify inherited states on both sides of an edit.
- Use [comments](notation.md#comments) for discoveries the symbols leave unexplained.
  Follow the [writing recommendations](recommendations.md#writing-comments).
  Identify unresolved readings by bar and alternatives in the report.
