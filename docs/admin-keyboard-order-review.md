# Admin keyboard card order — local review
Base: 11d2623de18bed4f05a500ee874e6c656c146228 (main).
Scope: preserve room management before creation when editing an admin field. User selected local validation only, without independent reviewers or production deployment.

## Findings / changes
- The keyboard-specific flex container used column-reverse, reversing visual order while the DOM and focus order remained unchanged.
- Changed only that declaration to column; retained compact keyboard mode, scrollable pane, focus visibility calculation, 44px edit controls, pointer/blur handling, and all non-editing styles.
- Added a static test that fails on the parent and an actual geometry assertion in the existing Chromium suite. The static test ran against the parent and failed at the new assertion; it passes on the candidate.

## Local review evidence
Ten source/regression perspectives: (1) visual card order matches DOM, (2) focus scrolling code unchanged, (3) portrait/landscape normal CSS untouched, (4) input editing and values untouched, (5) pointer/blur handling untouched, (6) keyboard edit target size untouched, (7) player mode excluded by selector, (8) game answer/score behavior untouched, (9) camera/permissions/transport untouched, (10) no API, auth, live data or audio changes. Browser verification for perspectives 1–6 remains pending; these are source checks, not visual claims.

| Validation | Result |
|---|---|
| New order contract, parent | Expected failure |
| New order contract, candidate | Pass |
| TypeScript build and Vite build | Pass |
| Camera transport, entry | Pass; entry 10 cycles/100 scenarios |
| Game UX and pacing | Pass; 10 cycles, 12,000 UX checks and 3,006 pacing cases |
| Show rounds, game-end and games | Pass; existing 10-cycle suites retained |
| Git diff --check | Pass |
| Actual Chromium | Blocked: /usr/bin/chromium wrapper exists but /usr/lib/chromium/chromium does not; startup assertion failed |
| Release gate | Incomplete: 10 full UI review/improvement cycles, independent reviews, CI and device verification not performed; no release |

No independent reviewer approval or production deployment is claimed.
