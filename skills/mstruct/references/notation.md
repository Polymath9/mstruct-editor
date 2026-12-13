# Notation by task

## Harmony

Write literal ASCII tokens, with case preserved. `Dm/F|ii6` pairs an actual chord
and its functional reading. `G7/D|V43` contains a bass after the first slash,
while `D7/F#|V65/V` uses a second slash in the Roman field for an applied target.
Use `chord` to check notes and `roman --key` for contextual degrees. Check the combined
event in the document for bass and seventh warnings. Special symbols such as `cto7`
may have no degree list. Look up tokens via `rules roman-special` or `rules special-chords`.
`C1` means a root alone. Two literal backslashes inside one field introduce an
alternative complete symbol in that same domain, e.g. `C\\Am|I`. Use only when
the interpretation calls for an alternative. A single quoted event `'G|V'` is secondary.

For a pivot from C to G, two Roman readings use `&` in the pivot region.
The relationship after `M:` is expressed in the old key. Close the pivot with `{/M}`.

```text
{BN:1}{TS:4/4}{D:1/4}{TC:C}{M:G|V}G|V&I,Am|vi&ii{/M},G|I,G|I;
```

A direct change without a pivot can use `{MH:G|V}G|I` from C. For a provisional
reference use `{TC:"C"}`. A mode tag alone does not change the tonal center.

## Tags and form

Query `tags --category form`, `tags --category cadence` or `tags QUERY`. Preserve case.
For ordinary tags, duration mode 1 uses `</token>` once, 2 permits either that or
`<token> … </token>`, 3 requires the pair. Attach to musical slots. `<*/token>`
closes an eligible active span with detached display. Parameterized families have
specific endings such as `</Seq>`. A cadence can be marked `</PAC>C|I;`.
For a configured form, check the parent and replacement columns. Example:

```text
{BN:1}{TS:4/4}{D:1/4}{TC:C}</Sonata_Form:E_Sub1>C|I,</Sonata_Form:E_Sub2>G|V,</Sonata_Form:D>Am|vi,</FORM_END:Sonata_Form>C|I;
```

## Repeats and endings

```text
{BN:1}{TS:4/4}{D:1}{TC:C}{||:}C|I;
{ENDING:1}G|V{/ENDING:1}{:||};
{ENDING:2}C|I{/ENDING};
```

Written bars and performed passes differ. `{||END}` marks a final barline before
the last semicolon. `{LB}` after a bar is a layout break.

## Comments

For a single event write `[/COMMENT:1]C|I`. For a range place `[COMMENT:1]` at
the start and `[/COMMENT]` at the last event. Use a fresh number and supply the matching
definition inside COMMENT (not the metadata comments field). Use `zh_cn` or `en`.

```text
[COMMENT:1<zh_cn>]
低音待核对。
[/COMMENT:1<zh_cn>]
[COMMENT:1<en>]
Bass to be verified.
[/COMMENT:1<en>]
```

Check the entire document after inserting both the anchor and the definition.
