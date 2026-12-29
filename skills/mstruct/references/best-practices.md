# MStruct best practices

Apply these conventions to new analysis within the requested scope. Preserve
existing decisions in a transcription or edit unless asked to revise them.

## Tempo directions

Write visible tempo directions in English in every score, including scores with
Chinese comments. For example, use `{TEMPO:Free time}` for an unmetered passage
and `{TEMPO:Slowing down}` for a gradual slowing. Keep comments in the user's
chosen language. Check the visible directions before delivery.

## Harmonic rhythm and event boundaries

Establish onsets, bass, harmonic outline and any clear function before adding
detail. Check subdivisions, anticipations and each return independently. Carry
an anticipated chord across the barline with `-` if it continues without a
fresh attack. Repeating the main symbol creates a second searchable event.
Distinguish a genuine restatement from a held chord or an accompaniment pattern.

When a brief bass movement or passing sonority merits its own slot within a
larger harmony, consider a secondary event in single quotes. Sequence searches
normally skip secondary events and continuations. Decide from the music which
events should define the progression.

Separate structural melody notes from passing tones, lingering parts, overtones
and reverb. A glissando, sweep or arpeggio can cover many notes in succession.
Check what actually sounds together and what harmony supports the gesture.
Use a cluster only for a perceived sound mass and N.C. only where appropriate.
When detail is unclear, preserve the defensible rhythm, bass and harmonic function.

## Tonal reference and voices

Distinguish a functional key, a prominent pitch center, a reference for
Roman numerals and the notes of a local line. Judge the bass, harmony and
melodic voices separately before deciding how they relate.

- Use an ordinary TC for an established key. A quoted reference such as
  `{TC:"d"}` lets you relate chords to D minor without claiming a definite key.
  Leave Roman blank on individual events when the comparison adds little.
  Use `{TC:None}` when dropping the reference entirely. Roman analysis then
  requires a new reference.
- Ask what the Roman explains. Parallel shapes or timbral changes outside
  common-practice harmony can make a succession of root degrees meaningless,
  even with TC set. Conversely a lone G may have clear dominant function in C
  (`G1|V`). Check for applied function and write it when established, e.g.
  `D7|V7/V` leading to G in C. Avoid forcing an applied reading on a passing chord.
- For a dominant seventh on the lowered second degree, check for tritone
  substitution first. In A minor, consider `Bb7|VS7` or `Bb7b5|VS7b5` when
  supported by the resolution. Check bass, thirds, suspensions and sevenths
  yourself. For example, `IV7` in A minor implies C# over D, while `IVDM7`
  implies C. A clean compiler report cannot establish the function.
- Use Centricity for a perceptible center. In MAIN it also sets TC, and closing
  the tag does not restore the previous TC. Mode and scale tags leave TC alone.
  A change of scale over one chord need not imply a modulation.
- For two useful readings of the same notes, give the clearest one first and
  use a [field alternative](notation.md#harmony) if the distinction matters.
  If a note itself is hard to hear, identify the note and voice in question.
  Avoid listing every chord a noisy recording might permit.

## Tensions belong in the main chord

Write the sounding harmony in the primary chord field. Keep the Roman field focused
on function, quality and inversion through the seventh. Put ninths, elevenths,
thirteenths and their alterations in the chord symbol. A comment or a parenthesized
alternative alone does not carry those tones into the primary chord.

- In A-flat major, use `Eb7b9|V7` for a dominant seventh with F-flat.
- In B-flat minor, `F7b9|V7` contains G-flat. If the seventh is absent, use
  `Faddb9|V`. Check alterations against the local key and applied target.
- When importing, compare the original label, expanded pitches and score notes at
  that position. An accidental applied twice can turn a ninth into a duplicate
  root. Correct it only with evidence. Preserve the original reading for review.

## Slash chords and suspensions

For an inversion, keep the complete root-position symbol before the slash,
e.g. `Am7/G` for the third inversion of Am7. For an independent upper chord,
the actual bass may lie outside it.
Use `chord` to verify all pitches, spelling and bass. A slash chord can already
contain a tension relative to the bass.

In A-flat major, A-flat under E-flat, G, B-flat and D-flat gives `Eb7/Ab`.
The ninth above the bass is present as B-flat. The Roman figures show the
seventh rising to the octave and the fourth resolving to the third.

```text
{BN:1}{TS:4/4}{1/2}{TC:Ab}Eb7/Ab|I[7,5,4-],Ab|[8,5,3];
```

When a suspension resolves over the same harmony, link the Roman events with
`[]`. This applies to both dominant and tonic, including sevenths, applied
dominants and resolutions across barlines. A suspension
in the chord field can still be written as `sus4`. Use explicit intervals above
the actual bass, including `b7` for a minor seventh and `b3` for a minor third.

```text
{BN:1}{TS:4/4}{1/2}{TC:C}G7sus4|V[b7,5,4-],G7|[b7,5,3];
Gsus4|V[5,4-],G|[5,3];
Csus4|I[5,4-],C|[5,3];
D7b9sus4|V[b7,5,4-]/V,D7b9|[b7,5,3]/V;
{TC:d}{1}A7sus4|V[b7,5,4-];A7|[b7,5,3];
```

The first list starts a chain with `-`. Continue with bare lists of the same
length, repeating the applied suffix. Omit the dash on the resolving list.
An isolated reading ends with `-x`, for example `V[5,4-x]`. Recalculate figures
for inversions. If the bass, tonal reference or repeat route changes, verify
the new context before linking. Do not infer a resolution merely from a label.
Check the complete passage and inspect the resulting pitches and warnings.
Review analogous returns for missed resolutions. A sustained sus color or a
direct move from G7sus4 to C without an intervening G third supplies no G 4–3.

## Form symbols

Write `[F:section|occurrence|theme]` at the start of the relevant material.
The capital letter names the large section. The **subscript** (third field)
identifies a smaller theme within it, using a letter or number. The **superscript**
(second field) counts appearances of that section and subtheme together, starting
at 1. Keep a separate count for each pair across returns. With no subscript,
count appearances of the section itself.

- `[F:A|1|a]` → `[F:A|1|b]` → `[F:A|2|a]` → `[F:A|1|c]` gives a its second
  appearance while c appears for the first time. If b returns next, use
  `[F:A|2|b]`. A new subtheme can first appear late in the piece.
- `[F:A|2|1]` marks the second appearance of numeric theme 1 in A.
- `[F:A||2]` means theme 2. `[F:A|2|]` means the second A. Leave unused fields
  empty. Resolve ambiguous labels such as `A2` from the music before recoding.
  Descriptive labels such as `[F:Intro||]` can stand alone. Where useful,
  distinguish different transitions (`[F:Transition||1]`, `[F:Transition||2]`)
  from returns of the same transition (`[F:Transition|2|]`). A local role
  such as `[F:D||Tr]` can identify a transition within D.

Compare the phrase lengths and corresponding downbeats on each return.
A vocal pickup can precede the structural boundary. Give a transition its
own form symbol when it forms a distinct passage. A short link occupying
the last bar of an otherwise intact eight-bar phrase usually belongs to
that phrase, even when it changes key. Its harmonic pattern can still carry
a tag. A return of introductory material in the outro can keep its material
letter while the preset tag describes its closing role.

## Evidence for tags

Use a pedal tag when a sustained or reiterated pitch anchors a passage
across changes of harmony. Follow that voice and the parts moving against it.
The pitch can become a non-chord tone or remain a chord tone throughout,
as in a tonic bass under I–IV64–I. An upper voice can also carry a pedal.
A common tone between two chords alone, an octave doubling or a repeated
note over one unchanged chord is insufficient.

For piano, check the sounding bass through each pedal release. The damper
pedal may sustain an earlier bass after a new note enters. Its markings
alone do not establish a pedal point. When a non-chord bass pedal sounds
under a chord, keep the bass in the chord symbol and analyze the harmony
above it in the Roman numeral. When the bass belongs to the chord, show
the inversion where it matters.

For a sequence, identify the model and compare its repetitions in the melody,
rhythm and harmony. End the tag on the last event of the last supported
repetition. If the melodic model breaks off while the roots keep moving by
fifths, the bass pattern alone does not extend the melodic sequence.

For a full analysis, assess the form against the configured families. Use a
matching preset when the structure supports it. If none fits, keep the form
symbols alone. A recurring A or a genre label cannot establish a preset.
Within a chosen preset, use all applicable subtags, including less prominent
formal events. Leave unmatched passages open and clear inherited sections
with the appropriate FORM_END when needed.

Mark clear cadences on the arrival event, including types other than PAC.
First establish a phrase ending, then identify the cadence. For PAC, verify
root-position V (or V7) to root-position I or i and tonic in the top voice at
arrival. The chord symbols alone cannot establish the melody or the boundary.
A mid-phrase V–I or an uninterrupted pop loop without closure gets no cadence
tag. If the type is uncertain, leave it open rather than guess.

## Annotation scope

Give each finding its own musical extent. A structural tag can span several
chords while a scale tag applies only to the line over one of them. On a
return, check the melody, voicing, bass and instrumentation again before
copying tags. Use a point comment for a local detail and a range for a
relationship across events. One range can compare two adjacent statements.
Leave the intervening music unmarked when comparing distant passages by
reference. Check bar references against repeats and identify the pass when
needed. Distinguish written bars from an unfolded count.
