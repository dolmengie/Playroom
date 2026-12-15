# Targeted regression fixes
Scope: repeated digits, countdown cues, result drum, timer alignment and 15-second answer window. No changes to pinned BGM, track mapping, music volume, intro or quiz sample sources.
Pre-review: digit identity, display cadence, scoring, reveal, sound synthesis, audio unlock, stage lifecycle, timer alignment, responsive layouts, server deadline.
Pass 1: repeated digits had no visual transition; added event-index keyed display, short separation and sequence indicator; centered start glyph; reserved symmetric timer columns and enlarged counts; stronger longer countdown with short release; replaced sparse tonal drum with deterministic percussion via unlocked Web Audio; server 15s and public duration assertion. CI pending. No claim of physical-device audio or ten completed cycles.

Pass 2: run 49581529183 passed 15-second server lifecycle and drum PCM tests but TypeScript found two unreachable resultDrum comparisons after early return. Removed those comparisons. Added real browser oscillator/buffer starts and identical digit transition tests; reduced number combo lengths from 10/12/14 to 8/10/12 while keeping 10-second exposure. CI pending.

Pass 3: CI run 49582017117 passed server, PCM, routing and 9/9 original BGM asset checks but failed the host countdown geometry assertion. Strengthened the exact answer HUD selector, explicit equal physical padding, fixed grid column assignments, and added viewport/game/round geometry to failure diagnostics. Kept the minimum 29px and <3px center-offset assertions unchanged. Browser recheck pending.
