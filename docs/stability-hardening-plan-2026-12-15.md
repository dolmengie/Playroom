# Playroom stability hardening — 2026-12-15

Baseline: f4ed9822a40420fb2d3fa21d22b2f028dd7c4950. Review branch only; do not merge until CI and acceptance checks pass. No claim of 100 independent reviewers or zero remaining defects.

| Area | Plan | Acceptance |
|---|---|---|
| Scoring | Reset per-game score deduplication on new game; preserve total | Same game 10 times, exactly one award each |
| Sync | Measure RTT, clock offset, phase drift; preserve 10-second server deadline | Two modes, 2–12 devices, delayed packets |
| Recovery | Session-bound token, validated reload, bounded reconnect | Reload, stale token, network switch, lost device |
| Audio | Preload readiness, retry and mixer isolation | iOS/Android/desktop real audio playback |
| Camera | Backpressure, stale-frame expiry, fallback and NAT coverage | 2–12 cameras, disconnect/permission denial |
| Answers | Require current round token; legacy tokenless room migration | Missing/stale/duplicate/concurrent/late input |
| Fairness | Audit seeded option shuffle (already present), audio readiness | Distribution and same-question parity |
| Rooms | Collision-safe insert, cleanup failed creation, expiry consistency | Create failure, close/reopen, expiry |
| Rendering | Capture actual frame timing, long-run memory, visual regressions | Real devices, opening and all 60 rounds |
| Security | Atomic login limit, no-store, rejoin token, duplicate socket guard, message limit | 5 attempts, expiry, unauthorized replay, safe privacy review |

First patch: scoring, token validation, rejoin, reload, reconnect backoff, room lifecycle, login limit, camera relay backpressure. Existing roster selection uses publicly listed names and embedded defaults; complete privacy requires a separate access-gate design without signup or participant passwords. Do not claim that roster privacy, TURN, audio or rendering are solved. Admin recovery for lost tab/session requires a host-approved team transfer. Test the change before production deployment.

Review gates: requirements, code evidence, security, concurrency, compatibility, data persistence, accessibility, device UX, regression, deployment. For each area, combine ten scenarios (normal, boundary, invalid input, duplicate, latency, disconnect, reload, multi-device, resource pressure, failure/recovery) with these ten gates for a 100-cell review matrix. This is a plan, not 100 completed independent reviews. Existing CI is not evidence of this patch passing.

## Second static review
- Found a late camera acquisition race if a restored participant exits before camera initialization completes; added a restore generation guard and track disposal.
- Extended the login lock window from the fifth reservation, and added a per-socket message quota (180 messages per 10 seconds), separate from camera rate limits.
- Added SQLite-backed automated coverage of the D1 login SQL, five wrong attempts, IP isolation, expiry, and success reset. This is not a live D1 or device test.
- Remaining blockers: real-device and actual deployment verification, access-gated roster privacy, host-approved lost-token recovery, audio readiness, sync calibration, rendering performance, and independent multi-reviewer assessment.

## Third review — reduced scope (10 perspectives per area)
Reviewed the following targeted criteria; statuses are evidence limits, not a claim of independent reviewers.
- Scoring: first/repeat game, deduplication, round scope, reset, end, cumulative score, concurrent answer, late answer, restart, legacy state. Replay regression added in first patch; CI pending.
- Sync: server authority, latency, jitter, missing sample, invalid sample, max correction, reconnect, phase stability, result timing, background. Added PING/PONG, bounded delay estimate, stable anchors and 10 sample tests. Asymmetric delay and device tests remain.
- Recovery: token, wrong token, reload, reconnect, duplicate socket, leave, camera cleanup, denied permission, tab loss, room expiry. Previous fixes plus heartbeat; lost-token transfer remains.
- Audio: local files, remote fallback, cache, load timeout, retry, stage scope, mute, background, BFCache, cross-device. Added bounded fetch, reuse cached samples, guarded ringtone startup, pageshow recovery. Cross-device readiness and actual mixing remain.
- Camera: permissions, stream ownership, frame size, throttling, queue, fallback, stale frames, closed room, reconnect, NAT. Existing stale-frame expiration confirmed; added closed-room signal guard. Real network tests remain.
- Answers: deadline, phase, role, current token, missing token, old token, duplicate, concurrent, numeric bounds, legacy. Tests extended in first patch; legacy tokenless states intentionally allowed.
- Fairness: seed, option order, answer index, distribution, unique choices, consistent scene, direct input, audio equality, rounds, accessibility. Existing seeded shuffle confirmed; added 60,000-question answer-position distribution check. Audio parity remains.
- Room lifecycle: create, collision, failure, expiry, leave, join, resume, close, DB state, existing socket. First patch partial; no scheduled expiry without requests yet.
- Rendering: layout, clipping, layering, opacity, animation, transitions, reduced motion, frame rate, memory, device. Existing CI coverage identified; real-device measurement not completed, no aesthetic changes.
- Security: credential attempt quota, expiry, session token, duplicate connection, replay, no-store, request length, request frequency, public roster, admin transfer. Existing changes reviewed; public roster/access gate still open.

## Fourth targeted review
- A delayed PONG could be associated with a later ping. Added monotonically increasing nonce echo and a 10-value server regression.
- A pending ringtone load could finish after the page was hidden. Invalidate audio epoch before cancelling playback.
- AbortSignal.timeout is not universal on older mobile browsers. Use AbortController plus an explicit timer and finally cleanup instead.
- Rendering inspection: active HeroOpening uses one shared RAF with cached dimensions, hidden-layer suppression, and cancellation on unmount. HeroObjectCinema is not mounted in this stable path. No rendering changes without frame-time evidence.
- No independent reviewers, browser/device acceptance or final CI pass claimed. Do not deploy solely on this review.

## Targeted reviews 5–10 (reduced scope)
- 5: expiry alarm maintained even in lobby, pause and reveal; close sockets after terminal state; legacy rooms retain existing behavior. Added expiry tests.
- 6: detect missing initial heartbeat; terminal room event stops retry, removes stored token, stops camera, keeps ended screen. Existing UI no longer shows reconnect warning for ended rooms.
- 7: retain departed team score/answer, restore only identical member set, rotate token, prevent mid-answer roster change, reset archived scores too.
- 8: invalid JSON shape normalized, string-only names, prototype key guard, unsupported API JSON error, one unavailable room no longer fails list. Public roster remains needed by existing picker; not claimed private.
- 9: relay payload scoped to round, ignore unknown participant frames, preserve legacy/test frames with no token. WebRTC/TURN and real device measurements remain.
- 10: cancel unused opening cue fetch on unmount and fallback when ResizeObserver unavailable; preserve animation choreography. No visual/frame-rate claims.

These are six focused static review/change passes, not six full independent 100-perspective audits. Added regression scenarios for new logic; CI and real-device results remain separate. No claims of zero defects or live deployment.

## Final regression follow-up
- CI 49565934110 failed at the browser assertion "No countdown during question playback". The check waited for a generic screening element that also exists during the preceding answer stage; the test socket also never replied to the newly introduced heartbeat, causing artificial reconnects. Retained the assertion and made the test wait for the specific game and phase before inspecting the DOM; mock socket now replies with nonce-matched PONG and emits close codes. Candidate fix, pending CI.
- Added camera cleanup on terminal close even if the terminal STATE packet is lost; ended-room leave is idempotent.
- Latest full regression run required before merge. Prior successful run: 49565049467. No real-device/network or production deployment claim.

## Privacy, camera and audio follow-up
- Family defaults moved from the public frontend bundle to an authenticated admin endpoint (repository history may still contain earlier values). Public lobby list redacts roster, member names, scores and round information. Selected-room details still provide roster names to preserve passwordless name selection. This limits bulk exposure but is not an access gate: full confidentiality would need invitation/access control or a changed entry workflow.
- Camera peer negotiation now checks room scope and active participant membership; pending ICE queues are bounded and asynchronous answers cannot be sent by a removed peer.
- Ringtone preload waits for all pending downloads to settle before retrying, preventing overlapping loads after one failed request.
- Added privacy regressions and mock support. Existing tests and latest CI must pass before deployment; real device verification is still separate.
