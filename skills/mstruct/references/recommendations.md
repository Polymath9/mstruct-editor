# Recommended output choices

Use these defaults where they clarify the analysis. Adjust them to the music
and the user's preferences. There is no target number of tags.

## Fit and context

For a new request, consider asking what the piece was written for, which version
is supplied and how the user plans to use the analysis. Ask only for context
that could matter. Proceed without optional answers. Let the recording or score
settle musical claims, even when a label or description suggests something else.

Use the [MStruct scope guide](https://mstruct-archive.com/docs/mstruct-introduction)
as a guide to information value. The following summary also works offline.

- Functional harmony generally supports both chord and Roman analysis.
- With weak tonality or parallel tertian or quartal harmonies, chord symbols,
  sections and comments can carry the analysis without much Roman notation.
- In rhythm- or timbre-led tracks, capture the harmonic outline and distinctive
  events. In tonal counterpoint, explain limits on representing individual lines.
- Where independent lines, serial processes, spectral change or non-12-tone
  tuning dominate, listen for any passages the format can describe faithfully.
  Atonality alone is no reason to decline. Even without a tonal center, recurring
  triads, identifiable collections or structured contrasts can be informative.

Judge the requested excerpt as well as the whole. If only part is tractable,
identify it and explain the limits. If the result would be almost entirely
placeholders, invented chords or generic remarks, decline the MStruct analysis
and name the audible feature the format misses. A lack of audio access is a
separate issue. Request the missing material instead of judging the piece.

## Listening and data analysis

For a whole piece, hear it through before detailed transcription when possible.
Learn its idiom, instrumentation, production, harmonic vocabulary and usual
rhythms. Use style to rank hypotheses. When a familiar upper structure stands
out, check the bass and inner voices for additional tones that could change
the chord quality. Test competing spellings against the voice leading.

Listen to a phrase with its lead-in and continuation. Follow individual lines
and compare returns. Pick a musical question that a measurement can resolve,
then check the result against the music again. Use available local tools or
short scripts appropriate to the source.

- **Timing.** Match the recording or take to the score first. Compare attacks
  and waveform peaks with the beat, pickup, tempo changes and repeats. Check
  whether a short note anticipates the next harmony or belongs to the current one.
  Build a beat grid for steady recordings. Use available project tempo maps
  (including Cubase), meter and offsets. For dense or syncopated passages,
  measure onset intervals before quantizing. Check for repeated template errors.
  For a fluctuating performance, fit the fewest tempo segments that keep the
  beat aligned through phrase endings and returns. Check accumulated drift
  before adding a correction. Preserve local pushes and delays in the playing.
  Use `{BPMhidden:1/4=120}` (with the actual beat unit and rate) for playback
  alignment. Show the initial tempo and only musically significant changes
  with `BPM`. Recheck the last beat against the recording after rounding.
  Within a bar prefer a suitable duration or empty slots for ordinary holds.
  Use `-` when a subdivision needs an anchor such as a comment or tempo change.
- **Pitches and voices.** For an unclear bass note or inner part, loop the
  passage, slow it without changing pitch or isolate a frequency band. Compare
  a spectrogram or pitch track with neighboring notes and a clearer return.
  Check for overtones, reverb and other instruments before adding a chord tone.
- **Patterns.** Align corresponding phrases by beat. With a score, MIDI or
  note table, compare onset, duration, register and interval above the bass
  across phrases. Does the melody transpose with the chords? Does one added
  note change the scale reading? Check exceptions against the original source.

When a repeated melody sounds more dissonant, compare the interval between
the sustained voice and the changing bass at the same beat in each statement.
Replay the lead-in to distinguish a held note from a short reverb tail.

If the evidence still conflicts, narrow the claim to what is clear. A pitch
estimate or the CLI's expansion of your own chord label cannot establish
what an instrument played. Report material gaps in access or verification.

## Choosing what to mark

- **Harmony.** When a long add/omit spelling obscures a clear upper triad or
  seventh chord, try a slash chord. Check that the bass and pitches still match.
  Look up special chords too. A natural fifth alongside the raised fourth
  favors #11. If the altered note replaces the fifth, consider b5. An omitted
  natural fifth alone cannot settle the spelling.
- **Form.** Sketch returns and contrasts before choosing a preset. In a song,
  compare verse–chorus, strophe–bridge and strophic readings against what
  actually returns. Use section tags for roles you can identify. A letter can
  identify the same material across returns without assigning it a verse or
  chorus role. Avoid inventing missing sections to complete a preset.
  Compare fragments, completions, transpositions, overlapping themes and changes
  of role. Explain unusual identifying letters at their first appearance.
- **Phrase endings.** Listen across the boundary. Weigh melodic rest, rhythmic
  release, bass motion, lyrics and the next entrance together. Recheck each
  return: the last pass of a continuing loop may close a phrase distinctly.
  A new section or a barline by itself is weak evidence.
- **Distinctive details.** Revisit exposed instrumental lines, fills and codas
  separately from the chord track. Tag a salient scale, sequence, pedal or
  other supported feature when it explains something the harmony misses.
  Attach it to the smallest faithful span. Skip routine motion and redundant tags.

For a [scale tag](notation.md#tags-and-form), establish the line's tonal anchor
and listen for the degrees that distinguish competing scales. Separate structural
tones from chromatic approaches. One altered chord extension alone cannot
establish a scale. A clear line can justify a tag within a single harmonic event.

## Writing comments

Judge significance against the style and the piece's own habits. A harmony
can stand out by interrupting an established pattern or by supporting a
familiar melody in a different way. Explain the audible consequence when
the symbols alone leave it unclear.

Consider timbre, sampling, sound design, performance, lyrics, space and groove
alongside theory. A familiar chord can become striking through a new synth
texture or a returning vocal line. Explain a recurring feature once, then
focus on meaningful differences. Use a range for observations spanning a phrase.

Write for a fellow musician. Start with the detail worth sharing. Explain what
changes, what stays the same or why a reading makes sense when that helps.
If the symbols already say everything, leave the comment out. A short remark
may suffice on a return. Give a more involved discovery room to develop.

Use natural sentences with enough context to follow the thought. In Chinese,
keep the subject, conditions and connecting words where they clarify the
relationship. Short fragments work when the meaning is clear. Avoid a running
tour of the score, staged suspense, personification and audit language.

When comparing returns, identify the shared material and the voice that
changes. Give the size or timing of the change when it helps the reader
hear it. If that change affects the perceived phrase length, distinguish the
impression from a measured change of meter or duration. When a detail is
uncertain, identify the specific voice and explain which reading depends on it.

State clear findings directly. Include an impression, analogy or open question
when it genuinely helps. Never manufacture doubt, first-person listening claims
or a particular emotional response to imitate an author. Preserve the confidence
of the original when translating. Keep processing notes, checklists and compiler
results in the delivery report.

Read the comments together once. Remove repeated introductions, instructions
to the listener and previews that add no insight. Check that each comparison
names the relevant voice or passage and still makes sense at its anchor.
