# Playroom: continuous quality and commercialization

## Product promise

Brain Survival is a warm, cheerful, polished family year-end game show. Optimize for ages 5–60+, shared laughter, understandable games and evidence of the correct answer, fair team play, low-friction host operation, cozy festive visual quality, and accessible sound/motion. Keep both recreation (host TV, participant answer pad) and game (all devices play, host controls progression) modes. Maintain camera-required admission (genuinely missing camera exception), existing game difficulty/score rules, O/X and continuously visible effects. Do not mistake more effects or higher difficulty for better fun. Do not replicate third-party games/assets; verify rights.

## Release protocol (fail closed)

1. Fetch current main, inspect open quality PRs, last run, exact commit SHA, and evidence. No concurrent candidate editing or forced pushes. If a candidate already exists, finish it first.
2. Perform a pre-work audit across the 10 dimensions below. Select the hour's theme and 3–5 independent review agents according to the theme (game designer, child/older-user accessibility, host/participant UX, visual/audio, QA/security). Roles are distinct reviewers, not claimed human participants.
3. Each reviewer independently provides reproducible evidence, impact, smallest useful proposed change and a regression plan. Exchange and challenge findings; resolve objections. Only unanimous approval of a specific improvement permits implementation; unresolved objections or unavailable independent reviewers block changes. Prioritize 1–2 changes, not speculative churn.
4. Add a failing regression contract that reproduces the issue on its parent, then fix and verify it; expand tests rather than relax/skip/delete/adapt assertions to make bad behavior green. For subjective changes, provide before/after screenshots/video and articulated criteria; do not claim human enjoyment without real consented feedback. Existing tests and IDs must remain. Review 10 perspectives and improve/retest across ten documented cycles on the latest candidate (no made-up passes).
5. Build candidate on a branch; require the existing Build Playroom workflow (including browser checks and Wrangler dry run) and Continuous quality on the latest candidate/merge commit, with current base, full executed checks, no failures/skips, no unresolved concerns and documented review consensus. Green earlier commits, syntax-only checks, or the new independent gate alone do not authorize release. Missing environment, browser or CI evidence is a blocker, not success.
6. Merge only on an up-to-date base with the recorded ten review cycles and no unresolved operational risk. Never force-push main; never alter live data, credentials, billing, retention, camera policy or external costs without explicit scope/approval. Do not disrupt a live event. If operational status is unknown, hold merge until safe. On deployment, confirm the actual released SHA via deployment metadata (static smoke alone does not establish version), then read-only production homepage/static smoke. If a regression is detected, stop subsequent changes and propose a verified targeted revert.
7. Write a succinct log to the PR or durable review ledger (hour/topic, base/head, each independent reviewer finding/objection/vote, accepted/rejected items, 10-cycle evidence, tests with counts and failures, known gaps, release status). If incomplete, preserve pending work for the next run. Report an alert only for a verified actual improvement or new actionable high-severity blocker; no noise for unchanged healthy cycles.

## Hourly focus rotation (KST)

| Hour | Focus |
|---|---|
| 00 | First impression, joining, brand |
| 01 | Young children and comprehension |
| 02 | Older adults, TV legibility |
| 03 | Appropriate difficulty / challenge progression |
| 04 | Team cooperation and fairness |
| 05 | Visual observation games |
| 06 | Memory games |
| 07 | Reasoning and number games |
| 08 | Listening games |
| 09 | Timing, physical interaction, active play |
| 10 | Rules, demonstration, practice |
| 11 | Correct answer, proof and scoring |
| 12 | Host workflow |
| 13 | Player workflow |
| 14 | Opening cinematic; motion continuity |
| 15 | Festive warmth, polish, visual consistency |
| 16 | BGM, cues, audio clarity |
| 17 | Mobile portrait/landscape and TV layouts |
| 18 | Accessibility, reduced motion, color, sound alternatives |
| 19 | Realtime sync, packet loss, reconnect |
| 20 | Camera permissions, recovery, privacy |
| 21 | Performance, low-end device, asset efficiency |
| 22 | Security, privacy, commercial readiness |
| 23 | Whole-suite regressions, test-system hardening |

Every hour all other essential gates still apply. Main CI-red repair and quality infrastructure take precedence over product design changes.

## Ten review perspectives

| Perspective | Evidence / pass criteria |
|---|---|
| Fun | meaningful game mechanics, pacing and varied challenge; never infer enjoyment from green CI |
| Comprehension | rules, demo, prompt, answer method, independently reproducible explanation |
| Inclusion | age-appropriate pathways, readable labels, accessible tap targets, contrast, sound/motion alternatives |
| Theme | bright warm year-end atmosphere; screenshot and visual hierarchy at actual sizes |
| Host / player | separate roles/modes, trusted gestures, one device/team, no unexpected controls |
| Correctness | deterministic seeds, independent oracle, time bound, O/X, no double scoring |
| Resilience | real Worker/DO/D1 with multiple clients; pause, reconnect, stale input/socket, deadline |
| Audio and graphics | actual cue, playback, frame continuity, no destructive volume or animation regressions |
| Security and operations | local-only synthetic data, no leaks, bounded requests, safe release and rollback |
| Regression / QA integrity | complete declared IDs, actual executed vs skipped, same SHA, add tests for new bugs |

## Executable foundation

Existing Build Playroom remains mandatory and unchanged. It includes all 20 games, seeded tests, timeline, media and real Chromium viewport checks using mocked application endpoints. The new `continuous-quality.yml` complements that with:

- `node scripts/quality-worker-e2e.mjs`: launches a genuine local Wrangler Worker with isolated D1 and Durable Object storage and a fixture HTML entry. Generates independent test-only database ID and config (no production credentials/DB). Multiple real Node WebSocket clients execute both game modes; authentication, duplicate joins and cookie, role authorization, synchronization, host loss and resume, recovery code rotation and stale socket closure, answer correctness/privacy, deadlines, missed/late answers and room closure. Six additional actual hard-restart contracts retain the same isolated D1/DO persistence across process-group termination: both modes, overdue memory with absent host, host-first manual pause, and partial answer/deadline/score preservation. A restarted standard (non-hibernating) socket instance clears stale connections and pauses only timed active games; remaining time uses the existing host-disconnect rule, not a replay or reconstruction of the unknown crash time. This is a protocol integration test, not a real full UI browser flow.
- `node scripts/quality-gate.mjs`: validates exact stable IDs and completeness in `quality-results/worker-e2e.json`; in GitHub Actions requires exact commit, run ID and run attempt, failing closed if any expected field is missing or malformed. Independently pins the original 26 bootstrap contract IDs (including a checksum) even before the first main merge and compares the reachable base manifest to preserve subsequent additions. Local runs may omit CI identity.
- `node --test scripts/quality-smoke.test.mjs scripts/quality-gate.test.mjs`: tests the detectors with positive and negative fixtures, including failures/skips/missing/duplicate entries, invalid asset URLs and SPA fallback.
- `node scripts/verify-camera-entry.mjs`: existing camera permission/cancel/timeout/privacy unit contracts, now also independently run by the new CI.
- `node scripts/quality-production-smoke.mjs`: read-only homepage and allowlisted direct same-origin JS/CSS entry assets. Bounded timeouts, no redirects, no API calls, no login, no active rooms. NOTE: GET /api/rooms has a cleanup side effect, so never call it as a production smoke. Hourly scheduled Actions at minute 17 only checks deployed static assets; the hourly agent runs deeper tests. Artifacts retained 21 days; PR/commit notes keep durable counts and decisions.

The new workflow is proposed via PR and does not bypass existing CI. Initial main CI failed the native-fullscreen test before the permission recovery scenario; candidate harness change uses a trusted welcome click and keeps the native assertion with diagnostics. The candidate passed actual Chromium and Wrangler dry-run on the prior exact PR SHA; re-run on every new exact candidate. This fixes the CI precondition, not a proven camera product defect.

## Continuous strengthening backlog

1. Evidence-based recovery of the baseline browser CI; retain all native assertions and distinguish UA emulation from real devices.
2. Real front-end + isolated backend integration: independent host/player browser contexts, virtual camera allow/deny/absence, real WebRTC test media, screenshots and timed screen transitions; both modes, 320/390/914px and TV, Safari/Firefox when available.
3. Add browser screen visual regression, actual click-area/contrast tests, reduced motion, offline/reconnect, audio playback and frame continuity; preserve original assets and user-approved theme.
4. Game fun and inclusiveness: review each mini-game's mechanics and rationale. Retain challenging mode while considering separate easier/practice mode with age-inclusive rules. Test first-attempt understanding, replay motivation, fairness and pacing with consented real users when available; no invented ratings or personal tracking.
5. Deterministic dependency lock, test runtime version, performance budget baseline, exact deploy SHA evidence, controlled device lab, scalable TURN and simultaneous room isolation, threat model and privacy audit. Do not claim commercial readiness until these are addressed.
6. Maintain a cumulative manifest of additional suites/contracts, failure-injection tests and evidence; every real incident becomes a retained test. Do not shrink previous coverage.

Native Samsung Internet, KakaoTalk embedded browser, physical iOS, actual TV mirroring, audio perceptual quality, and humans' enjoyment require separate real-device/user validation; do not label them passed from Chromium UA or synthetic clients.

## Private Cloudflare Preview infrastructure

The existing Cloudflare Workers Builds non-production command `npx wrangler preview` must still run and succeed for the exact candidate. This is a real isolated Preview deployment, not a dry run. Preview `DB` points only to the separately provisioned free `playroom-preview-db` (empty rooms schema); `ROOMS` uses the same class in its automatically isolated Preview namespace. Never copy production rows, secrets or credentials to Preview.

Public Playroom Preview hostnames are disabled (`preview_urls = false`); production workers.dev remains enabled and there are no custom Preview hosts. This avoids exposing private content without activating a billing-gated Access subscription. Cloudflare explicitly supports a deployed Preview with no URL: [Preview hostnames](https://developers.cloudflare.com/workers/previews/custom-domains/) and [build troubleshooting](https://developers.cloudflare.com/workers/ci-cd/builds/troubleshoot/). No Preview URL is expected, not a reason to skip or waive the real build. Require the exact SHA successful Workers Build and Preview deployment/binding metadata. Never substitute Version URLs (which use production resources). Public Preview HTTP/WS interaction is not available; the real isolated local/CI Worker and Chromium checks remain mandatory.

`python3 scripts/quality-preview-config.py --test` detects missing/unsafe bindings, wrong database, public Preview routing, production URL disablement and missing/foreign DO configuration; the approved DB ID is not a credential. For this repair use `--parent <exact-parent-wrangler.toml>` to check every non-Preview production field is unchanged. The static detector does not itself prove remote resource existence, namespace isolation or deployment; capture dashboard evidence and CI separately. Do not change the approved ID or access policy without authorization.
