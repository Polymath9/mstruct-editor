# Notation by task

## Harmony

See [best practices](best-practices.md) for tensions, slash chords and linked figured bass.

Write literal ASCII tokens, with case preserved. `Dm/F|ii6` pairs an actual chord
and its functional reading. `G7/D|V43` contains a bass after the first slash,
while `D7/F#|V65/V` uses a second slash in the Roman field for an applied target.
Use `chord` to check notes and `roman --key` for contextual degrees. Check the combined
event in the document for bass and seventh warnings. Special symbols such as `cto7`
may have no degree list. Look up tokens via `rules roman-special` or `rules special-chords`.
`C1` means a root alone. Two literal backslashes inside one field introduce an
alternative complete symbol in that same domain, e.g. `C\\Am|I`. Use only when
the interpretation calls for an alternative. A single quoted event `'G|V'` is secondary.

An unmodified lowercase basic Roman numeral can take `7sus`. It gives the root,
perfect fifth and minor seventh, with no third or implied fourth. In a minor key,
`i7sus` can express tonic function while sharing the degrees `1 5 b7` with
`IDM7sus`. Choose the spelling by context. The same rule covers `v7sus` and
`nvii7sus`. It does not extend to `isus`, `iM7sus` or `i7b5sus`.

For a pivot from C to G, two Roman readings use `&` in the pivot region.
The relationship after `M:` is expressed in the old key. Close the pivot with `{/M}`.

```text
{BN:1}{TS:4/4}{1/4}{TC:C}{M:G|V}G|V&I,Am|vi&ii{/M},G|I,G|I;
```

A direct change without a pivot can use `{MH:G|V}G|I` from C. For a provisional
reference use `{TC:"C"}`. A mode tag alone does not change the tonal center.

Here F is the center at first. After the break, D minor is only a reference.
The first two parallel minor ninths have no Roman reading. The last one
provides a point of comparison with D minor.

```text
{BN:1}{TS:4/4}{1}<Centricity:f>Fm7|i7;
</Centricity>{TC:None}N.C.;
{TC:"d"}<Constant_Structure>Bm9|;Cm9|;Dm9|i7</Constant_Structure>;
```

## Tags and form

Use the [form and cadence conventions](best-practices.md#form-symbols).
Place one `[F:section|occurrence|theme]` per marked slot before the event.
Use ASCII for all three fields, with a nonempty section.
Form symbols and preset tags can share a slot. Query `tags --category form`,
`tags --category cadence` or `tags QUERY`. Page through results with `--offset`
or search a family directly, e.g. `tags Pop_Form`. Preserve case and parameters.

For preset form tags, check parent, replacement and duration. An implicit
section such as `</Pop_Form:Verse>` stays active until replaced or cleared.
Use `</FORM_END:Pop_Form>` at the first slot outside that family if needed.
Only tags with `allow_global=1` are eligible for whole-piece GLOBAL_TAGS.

For cadences, place the configured token on the arrival, e.g. `</PAC>C|I;`.
For scales, `tags altered --category tonal` returns the stem `<AlteredScale:>`.
Add the `Scale_` prefix and the scale root in MAIN. Use
`</Scale_AlteredScale:C>` for a single slot or
`<Scale_AlteredScale:C> … </Scale_AlteredScale>` for a span. This leaves TC intact.

The following slots illustrate placement. Assume the larger form and the
instrumental run have already been established from the source.

```text
{BN:1}{TS:4/4}{1}{TC:C}[F:A|1|a]</Pop_Form:Verse>C|I;
</Scale_AlteredScale:G>G7#9|V7;
[F:B|1|a]</Pop_Form:Chorus>C|I;
```

## Other tags

For ordinary tags, duration mode 1 uses `</token>` once, 2 permits either that or
`<token> … </token>`, 3 requires the pair. Attach to musical slots. `<*/token>`
closes an eligible active span with detached display. Parameterized families have
specific endings such as `</Seq>`.

## Sonata section syntax

```text
{BN:1}{TS:4/4}{1/4}{TC:C}</Sonata_Form:E_Sub1>C|I,</Sonata_Form:E_Sub2>G|V,</Sonata_Form:D>Am|vi,</FORM_END:Sonata_Form>C|I;
```

## Repeats and endings

```text
{BN:1}{TS:4/4}{1}{TC:C}{||:}C|I;
{ENDING:1}G|V{/ENDING:1}{:||};
{ENDING:2}C|I{/ENDING};
```

Written bars and performed passes differ. `{||END}` marks a final barline before
the last semicolon. `{LB}` after a bar is a layout break.

## Comments

Use the [writing recommendations](recommendations.md#writing-comments) for prose.
When creating a file with `new --from`, start with music without comment anchors.
The command validates a complete document before saving, and the raw MAIN input
cannot supply the definitions. Then add anchors and their bodies together in
the saved file.
For a single event write `[/COMMENT:1]C|I`. For a range place `[COMMENT:1]` at
the start and `[/COMMENT]` at the last event. Use a fresh number and supply the matching
definition inside COMMENT (not the metadata comments field). Use `zh_cn` or `en`.

```text
[COMMENT:1<zh_cn>]
钢琴左手还在弹C，右手已经提前半拍弹出了下一小节的旋律。
[/COMMENT:1<zh_cn>]
[COMMENT:1<en>]
The left hand is still playing C when the right hand starts the next bar’s melody half a beat early.
[/COMMENT:1<en>]
```

Check the entire document after inserting both the anchor and the definition.
