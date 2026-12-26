# Integrated candidate review — 2026-12-26 KST

Scope: audio retrieval fallback, camera transport and TURN, admin landscape and
keyboard, answer submission touch target. Baseline: main 8e7b49a. The older PR 18
tree is not reused because main reverted unrelated PR 17 changes.

## Pre-work review (10 perspectives)
1. ICE candidate ordering; 2. disconnect/retry state; 3. capture/sender load;
4. relay fallback; 5. credential security/authorization; 6. landscape sizing;
7. mobile keyboard/pointer interaction; 8. answer touch target/submit behavior;
9. audio retry and provenance; 10. gameplay/rejoin/CI regression.

Three independent reviewers (camera, UI, security/QA) identified risks before
implementation and reviewed the changed candidate. Findings and focused iterations:

| Finding | Improvement | Verification |
|---|---|---|
| Early ICE may arrive before SDP; stale generation | Bounded per-peer generation queue and drain after remote SDP | Mock transport suite passes; real browser ICE pending |
| Transient disconnect can thrash | Initial timeout, grace, bounded backoff and generation checks | Transport suite passes |
| High capture/encoding load | 640×480/15fps/500kbps targets and compatible fallback | Capture mocks and 100 camera-entry cases pass |
| Old remote stream can survive replacement | Clear stale stream and attach generation to stream; guard offer request | Camera reviewer re-check and transport tests pass |
| Relay credentials need server authorization | Short-lived, server-only credentials, bearer/live socket checks, bounded stable slot cache | TURN mock/auth/cache/rotation/expiry/ended-room tests pass |
| Admin branding clipped in landscape | Responsive grid/title sizing without horizontal overflow | Chromium six viewport checks pass |
| Focus keyboard can obscure fields or shift clicked controls | Visual viewport scroll, pointer/blur handling and focus visibility | Chromium synthetic keyboard and pointer checks pass |
| Submit target too short | Minimum size and no flex shrink | Numeric submission and 46px target pass in Chromium |
| Unreliable raw audio fetch | Retry original; pinned GitHub raw asset CDN fallback; fail closed | Mock fetch tests pass; existing audio source content unchanged |
| Regression gates | Existing camera entry, game end/rejoin, games seeds, rounds, smoke/gate tests | Pass locally; isolated Worker 26/28 executed passed, 2 failed, 30 expected; native ICE unavailable locally |

These are focused checks/iterations, **not ten completed full repository
review-and-improvement cycles**. Independent reviewers approved candidate
publication for CI, not production release. Full qualifying cycles: 0/10.
Exact-head Build, Continuous quality, Cloudflare Preview, native ICE, isolated
Worker, full regression and operation safety remain mandatory. Local native ICE
candidate gathering failed in loopback-only environment; CI test remains required.
Two isolated Worker scoring/progression cases failed with clock memorize
disconnect/failure; compare baseline rather than assuming a cause. No claim of
production TURN activation or physical-device Wi-Fi root cause.
