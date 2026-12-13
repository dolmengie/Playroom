# Brain Survivor review — 2026-12-13

Scope: source review of the host and player UI, fullscreen CSS, twenty-game catalog and challenge engine, server room lifecycle and existing regression tests. No live multi-device or visual test performed in this review environment.

## Changes
- Preserve host-only full-screen question presentation and all twenty games; phase-aware timer meter and urgent final three seconds, focus indicators, connection recovery notice, team score chips.
- Server owns a ten-second answer deadline; duplicate starts and stale round submissions cannot overwrite the active round. Duplicate answers return the existing state, rejected answers return a visible error. Participant UI distinguishes pending submission from server-acknowledged submission.
- Keep next-round waiting in LOBBY; prevent a closing duplicate host socket from pausing a room that still has a host; audio restart on resume; prevent pause when there is no timed phase. Preserve earned scores when ending a mini-game; confirm early game end.
- Separate presentation enhancements from fullscreen layout; constants for answer time, round count and points; expanded server regression test.

## Verification
Run npm run build (game rules, game lifecycle, audio tests, TypeScript/Vite, Chromium layout checks). Live device acceptance: host and two participants; portrait/landscape; camera denied; interrupted network and reconnect; timed answers; reveal and next game; native fullscreen throughout. Native fullscreen is subject to browser user-gesture requirements.

## Remaining technical debt
App.tsx still owns many UI states and views; extract room transport and host/player views in smaller subsequent changes with browser regressions. Static game rounds are deterministic; random variants need independent answer generation and per-game difficulty validation. Existing score policy is one award per game/round until explicit reset. Review camera latency over real networks and verify accessibility/contrast visually. 
