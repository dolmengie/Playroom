# TURN workerd transport incident

Base: 46e1f8e7b271205bebe078a9536f3c34b5abd7d7. User supplied production diagnostics showing provider_network for both peers, confirmed no game running, and approved this PR only to omit independent review and ten full cycles while retaining CI-before-release.

Reproduction: actual workerd with the production compatibility date and flags, fake isolated outbound provider, synthetic secrets. The old implementation threw TypeError: Invalid redirect value. Use "follow" or "manual". To use "error", enable the fetch_redirect_error compatibility flag. The outbound provider received zero requests. The retained runtime test fails on the base with provider_network instead of issued; after switching to manual, it passes issuance, rejected redirect and 503 recovery.

| Perspective | Finding, improvement and verification |
|---|---|
| Game pacing | No score/timer/content changes; existing fallback preserved. |
| Comprehension | Add a bounded Secret-format error label; existing other diagnoses retained. |
| Inclusion | Existing accessible camera modal and layout untouched. |
| Theme | No visual redesign. |
| Host/player | Both peers use same trusted endpoint; room checks unchanged. |
| Correctness | Worker-compatible manual redirect, non-2xx rejected. Actual runtime regression passes. |
| Resilience | One retry for network or 502/503/504 under shared 5-second deadline; never retry auth, limit or redirect. Transport cases passed. |
| Audio/video | No camera capture/audio changes; app and media tests retained. |
| Security/operations | No redirects followed, no raw exception or secret exposed, reject unsafe secret header characters, no billing or production-secret edits. |
| QA | Retain full checks and add workerd test to build. Prior base CI failed Chromium profile cleanup; rerun base and isolate browser process group, graceful shutdown before cleanup. |

Local verification: base actual runtime test failed as expected; fixed actual runtime test passed. Camera transport/diagnostics, game-end suite, typecheck, Vite build and diff check passed. Browser executable unavailable locally; CI must run all browser checks. No production API credential issuance or physical phone connection tested. One source review/targeted test pass, not ten complete review cycles, as explicitly waived. Provider secrets, billing, deployment configuration and live room data unchanged.
