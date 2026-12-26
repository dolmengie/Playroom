# Selected ICE path adaptive camera quality

Base: 6fb9095cf923c26b3c20db0565185e3f77ef7b54; both main CI workflows green.
Goal: maintain TV-readable face video with eight participants; reduce TURN media bandwidth rather than reduce direct camera quality.

| Perspective | Finding / improvement / verification |
|---|---|
| Game pacing | Keep peer warm and reveal timing unchanged; no new negotiation, no game-phase changes. |
| Comprehension | Existing actual receive resolution/FPS/bitrate/path diagnosis retained; avoid claiming configured caps are measured values. |
| Inclusion | Direct 640×480/15/500 kbps, TURN 480×360/12/300 kbps; no upscaling smaller sources. TV and physical-browser readability unverified. |
| Theme | No layout/appearance changes. |
| Host/player | Each participant's local video sender changes only on confirmed local or remote relay selection; no host command or new signaling. |
| Correctness | Direct/relay/unknown/migration, explicit scale restoration, forced SDP refresh, native parameter test in CI; unit checks passed. |
| Resilience | Unknown stats preserve last known quality; unsupported parameter API leaves native browser behavior; retries on next bounded two-second poll. |
| Audio/video | No audio sender settings, capture constraints, JPEG logic, TURN issuance or route policy changes; camera transport/diagnostic tests passed. |
| Security/operations | No additional network calls or data logging; generation guard prevents stale report from changing replacement peer; stop poll on cleanup. |
| Regression/QA | New ten repeated route/control scenarios and stale-peer case passed; camera transport/diagnostics, game-end, TS and Vite build passed; real Chromium test must run in CI. |

One local source audit and targeted regression pass; ten full review/improvement cycles and independent review omitted under the user’s explicit one-PR exception. User confirmed no running games and approved deployment after passing CI. No production deployment or physical TV validation performed at this point.
