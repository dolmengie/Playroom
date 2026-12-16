# Camera and browser rejoin recovery — 2026-12-16

## Scope and pre-work review (10 perspectives)
1. Preserve mandatory camera permission; denied permission never registers a new participant.
2. Distinguish physical camera absence from permission denial, retain existing silhouette fallback.
3. Samsung site permission can remain blocked despite Android app permission; provide site-specific recovery instructions without attempting to change browser permissions.
4. Kakao WebView can ask again after reopening; avoid optional second capture and never auto-request on focus or reload.
5. Reuse existing room/team identity after session storage disappears; avoid storing a bearer credential in localStorage.
6. If storage or cookie is lost, recover only using a host-issued time-limited credential, not public team/member names alone.
7. Safely retire stale sockets; validate the token and serialize connection changes with room commands.
8. Preserve score, previously submitted answers, team identity, host authority and explicit leave behavior.
9. Ensure joins, cancellation, errors, screen controls and camera privacy remain coherent in both modes.
10. Validate game/UI regression tests and diagnose the prior failed release gate before publishing.

## Review and improvement log
Each pass was applied to the previous pass's code; TypeScript and the room regression suite were rerun after it. The suite includes ten repeated groups of ten camera and ten rejoin perspectives, along with normal game and security cases. These are code reviews and automated scenario checks, not ten physical-phone inspections.

| Pass | Finding and adjustment | Local verification |
| --- | --- | --- |
| 1 | Interrupted work had secure room cookies but relied on remembered team metadata. Added authenticated prefill if the cookie survives independently of metadata. | TypeScript and room regressions pass. |
| 2 | Network failures could be mislabeled as missing credentials. Differentiate transport and HTTP failure from auth recovery. | TypeScript and room regressions pass. |
| 3 | A stale live socket could reject a returning browser; simultaneous join and WS upgrade could race. Serialize upgrades and retire previous sockets only after valid credential verification. | TypeScript and room regressions pass. |
| 4 | A stale close could leak an interval or duplicate a connection. Scope heartbeat cleanup to each individual socket and wait for closing socket. | TypeScript and room regressions pass. |
| 5 | In-room camera restoration lacked cancellation and a synchronous duplicate-attempt guard. Abort when leaving or displaced; discard late capture. | TypeScript and room regressions pass. |
| 6 | Samsung site vs Android permissions and Kakao prompt behavior needed clearer guidance. Add device/site steps, external browser guidance, and recovery-code explanation. | TypeScript and room regressions pass; physical menu behavior not tested. |
| 7 | Recovery controls may overflow narrow screens. Apply scroll/word-wrap/compact guidance styles. | TypeScript and room regressions pass; viewport checks remain in CI. |
| 8 | Pending socket retry could duplicate on browser return; stale open/error callbacks needed guards. Add connection-state checks and safer error cleanup. | TypeScript and room regressions pass. |
| 9 | Host capture still performed optional lens requests in affected browsers; old socket callback and cookie validation needed hardening. Apply single capture options and reject malformed tokens/stale connection callbacks. | TypeScript and room regressions pass. |
| 10 | Existing-team button copy and terminal host recovery state needed clarification. Make valid rejoin visible and suppress code issuance for ended rooms. | TypeScript and room regressions pass. |

## Final verification and release
- TypeScript and Vite production build passed (sparse checkout lacks unrelated media resources).
- Room lifecycle, authentication, pause/answer/score, both game modes, 100 camera recovery and 100 rejoin scenario checks passed on the final version.
- Added ten actual durable-object route simulations of authenticated WebSocket upgrade/replacement, stale close, invalid token rejection and reconnect. All pass.
- 30,000 game rounds, 60,000 seeded questions, 12,000 UX code/data checks, 7,500 counting rounds, and recorded drum gain checked locally.
- Previous GitHub Actions release (401) completed 1,301 viewport tests with no layout findings but failed when the camera browser harness tried deleting an active Chromium profile. Wait for the browser process to exit, retry cleanup, and preserve the primary assertion. Added cookie-only and erased-cookie test cases.
- Local Chromium executable was unavailable (wrapper points to missing binary); local physical-browser/media suite cannot be marked passed. Full media and browser verification is delegated to GitHub Actions. The user's actual Samsung Internet and Kakao WebView permission dialogs cannot be simulated faithfully by Chromium.
- If a browser deletes both cookie and metadata, the host must issue a one-time six-digit code (2 minutes, 5 invalid attempts). Rejoin still requires camera permission. Browser popup persistence is controlled by the browser/OS, not the site.
