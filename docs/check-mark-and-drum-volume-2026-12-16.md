# Sequential check marks, check cues and drum volume — 2026-12-16

## Pre-change review (10 perspectives)
1. Show an unmistakable circle and V instead of merely numbering each object.
2. Keep prior check marks visible and the original object identifiable.
3. Advance one logical object at a time at a readable cadence; display the numeric total.
4. Count only eligible objects; paired differences count once.
5. Play one distinct short effect for each positive check, not for silence.
6. Do not mask the original audio question or change scoring.
7. Avoid duplicate, delayed or stale sounds across pause, mute, hidden tabs and round changes.
8. Hold the final answer until the evidence has completed.
9. Increase only the existing drum sound by another 20%, retain the recording and O/X onset, prevent clipping.
10. Preserve non-count games, room modes, screen layouts, accessibility and regression checks.

## Review and improvement record
| Review | Finding / improvement | Evidence |
|---|---|---|
| 1 | Prior numbered circles did not clearly look like checks. Render SVG V inside a green circular badge, with gold ring only for the current check. | Same original target index; existing marks remain persistent. |
| 2 | Small seed badges can obscure the item being counted. Outline the seed badge and keep the fill translucent; ring fish separately from its corner V. | Seed geometry invariant (minimum 25 SVG units spacing); narrow layout checks. |
| 3 | Previous 0.34s visual cadence felt rushed. Increase fish/seed cadence to 0.48s and differences to 0.62s; keep arrow scores at 0.65s. | Event intervals exceed the maximum 0.25s frame clock step; every final answer matches original score. |
| 4 | No check effect existed. Use a separate 1320 Hz triangle cue with 0.12s decay and moderate effects gain. | Unique cue routing; browser test tracks the actual Web Audio oscillator start. |
| 5 | Audio questions need their original sound audible before marking. Move the fart check to the end of its original tone (0.43s); silence shows a non-counted slot without a check cue. | Original playback plan and silence eligibility retained; exact event timing tests. |
| 6 | Re-render, pause, mute or new round can cause duplicate/stale effects. Add a round-scoped observed-slot cursor that consumes inactive slots and does not replay them. | Cursor assertions per event; repeated render, mute/unmute, new round, inactive scope. |
| 7 | Make number changes obvious without jitter. Keep the compact, high-contrast counter and use a short opacity pulse, disabled for reduced motion. | Existing counter contrast assertion; browser checks for tally and V marks. |
| 8 | Drum volume should be relative to the prior setting, not original. Set the linear drum-only gain factor to 1.8 (previously 1.5), preserving soft limiter. | Real WAV RMS ratios vs previous setting: 1.2000, 1.2000, 1.1974, 1.1942 at 10%, 35%, 65%, 100% volume; peak <= 0.9800. |
| 9 | Browser assertions must distinguish one logical check from two corresponding picture marks; arrow score labels also require a testable V. Add DOM/oscillator checks and mark arrow score V explicitly. | Browser regression covers five count games, first and final checks, pause and responsive viewports. |
| 10 | Check whole-project behavior and release integrity. Keep source changes isolated and add the new assertions to the existing release suite; no modifications to original media. | Ten automated 10-perspective count audits: 7,500 rounds and 80,450 event boundaries; 12,000 UX code/data checks; room/terminal/privacy tests; TypeScript and Vite. |

The count audit tests each of ten independently seeded passes against the corrected implementation: 750 counted rounds and their event boundaries per pass, plus drum limiter invariants. These are automated review passes, not ten manual visual inspections. The local checkout deliberately lacks unchanged ringtone and other production assets; full audio/asset and complete browser gates are delegated to existing connected CI. Local PCM drum measurement uses the actual checked-in recording.
