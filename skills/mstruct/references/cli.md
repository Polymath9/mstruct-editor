# Local compiler

Resolve paths relative to the installed skill directory containing SKILL.md.

- Installed copy: read `CLI_PATH.txt` as a single literal path, never as shell code.
  On Windows use PowerShell `& $cli doctor`, where `$cli` holds the path to `mstruct.cmd`.
  For a `.mjs` path use `node $cli doctor`. On macOS use `sh "$cli" doctor`.
- Source checkout or development link: resolve the directory's real path first
  (on Windows a junction's `Target`, or `node -p "require('fs').realpathSync(process.argv[1])" PATH`).
  Use `node "<real-skill-dir>/../../cli/main.mjs" doctor` with Node 22.13+.
- Manual install: use an available `mstruct` command, `mstruct.cmd` beside the Windows
  executable, or `Contents/Resources/cli/mstruct` inside the macOS app. If the editor
  moved, ask for its new location. Do not scan personal directories or install software silently.

Below, `mstruct` stands for that invocation. Arguments are literal. Use UTF-8 files for
music text, particularly when it contains shell punctuation. Use `--` before a positional
value beginning with a dash. All commands return JSON by default except help.

```text
mstruct doctor
mstruct check draft.txt --main
mstruct new piece.mstruct --from draft.txt --title "Etude"
mstruct check piece.mstruct
mstruct inspect piece.mstruct --bars 4-8
mstruct chord "G7/B"
mstruct roman "V65/IV" --key C
mstruct tags PAC --category cadence
mstruct tags --category form --offset 30
mstruct rules
mstruct rules roman-special --find Ger
mstruct timeline check take.mstructtime --analysis piece.mstruct
```

- Exit 0 = successful (read warnings), 1 = invalid content, 2 = usage, IO, profile or
  runtime failure. Error line/column are one-based within the indicated section,
  not absolute file coordinates. Document errors can refer to metadata or comment blocks.
- `--main` expects raw, self-contained music without a MAIN envelope. It does not
  check COMMENT definitions from a separate file. Use full document validation for those.
  `new` without `--from` creates a one-event placeholder. Replace it before delivery.
- `inspect` uses written bar numbers, whole-note fractions for offsets and durations,
  and compiler pitches rather than recorded voicings. An empty result can mean no matching bar.
- `rules` lists tables. Filter by table name with or without .csv. `tags` searches
  ordinary, form, cadence, tonal and sequence tables. Results are pages of 30.
  Lookup is not validation of a tag in its musical context.
- Default profile is the offline snapshot. `--profile PATH` selects a verified JSON bundle.
  `exact` means an identical binding, `compatible` means same ID and format with a different
  hash, `unbound` means no binding. `check FILE --exact` rejects either fallback.
  Use an exact bundle for historical reproduction. No check writes to its input.
