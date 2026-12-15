# Count proof and recorded drum gain — 2026-12-16

## Pre-change review (10 perspectives)
1. Preserve the previously pinned 7.65-second real recording and 2460ms O/X onset.
2. Raise only the recorded drum, not the music, voice, other result or quiz cues.
3. Respect mute, volume changes, late offset, stop, and disposal.
4. Prevent hard clipping at maximum volume.
5. Derive counted objects from the same scene and scoring data.
6. Preserve original positions and pair identity; exclude distractors and silence.
7. Increment one count at a time, with visible current and persistent passed marks.
8. Disclose the final answer and enable team reveal only after evidence.
9. Support both room modes, pause/visibility, and all viewport shapes.
10. Preserve all other games, assets, answer pads, timing, and result flow.

## Review / improvement record
| Review | Finding and improvement | Validation |
|---|---|---|
| 1 | Original count games replay and then display a static answer. Add deterministic per-object plan and cumulative count during the replay phase; retain final hold. | Independently compare planned sums to generated solutions and check stage bounds. |
| 2 | Audio gain was previously capped at 1; raising the cap could clip peaks. Apply a drum-specific +50% amplitude waveshaper with a continuous soft knee, retaining original control gain and source. | Test curve symmetry, monotonicity, exact linear gain, bounded output and isolated connection/cleanup; actual WAV hash unchanged. |
| 3 | Fish types, white seeds, identical pictures and silent audio need exclusions. Use eligibility and original indexes, and share the quiz audio start delay. | 7,500 seeded count rounds and 80,450 discrete event boundaries, including silent intervals, across 10 automated 10-perspective audit passes. |
| 4 | Dense seed badges could overlap; arrow labels near the bullseye could collide. Space all 30 seed locations at least 25 SVG units apart, and add a per-arrow score list with active hit ring. | All allowed black/white count combinations meet geometry and seed count invariants. |
| 5 | Numbered check marks need readable contrast, mobile space, and persistence; two picture marks are paired, never counted twice. Add SVG badge, compact counter, audio slot grid and responsive proof layouts. | TypeScript and Vite build completed; normal scoring and question presentation unchanged except seed spacing. |
| 6 | Invalid elapsed input could reveal all marks; generic proof conditions were hard to read. Normalize NaN/negative elapsed, name proof visibility and add accessible badge labels. | Build repeated; negative and NaN inputs explicitly tested; count evidence remains scoped to the reveal round. |
| 7 | Validate real-recording boost at user slider levels rather than inferred loudness. Add PCM regression measured from recorded WAV. | RMS multiplier 1.5000 at 10/35%, 1.4994 at 65%, 1.4975 at 100%; peak below 0.981. |
| 8 | Verify regression beyond the new games. Preserve the existing test suite and add the count audit to release build. | Existing 30,000 game rounds, 2,860 result group cases, 12,000 UX code/data checks pass. |
| 9 | Verify real browser state: no early final answer, growing tally, persistent markers and no clipping. Extend the existing browser regression across count games and pause. | Sparse local Chromium: 320×570, 914×411, and 1440×900 passed 12 layout/behavior checks, no findings; complete full release suite still required. |
| 10 | Final check of exact uploaded content, full CI and operational deployment. | Screenshot inspection found the counter label was too light against the inherited cream background. Use a dark green label/value on a light green panel and center the pair, with an explicit contrast assertion. Local TypeScript/Vite and source hashes checked; full connected CI and production status remain release gates. |

The repeated automated audit is not a claim of ten manual visual inspections. Build output from the sparse local checkout omits unchanged production media, so the complete asset/browser and Cloudflare deployment gates must run in the connected repository. The original audio file, BGM routing, cymbal timing, and quiz answer logic remain unchanged.
