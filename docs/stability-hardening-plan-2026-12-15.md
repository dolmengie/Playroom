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
