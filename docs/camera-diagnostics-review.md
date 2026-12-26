# Camera diagnostics and admin keyboard order
Base: 11d2623de18bed4f05a500ee874e6c656c146228 (main).
Scope: host-only automatic WebRTC observation, plus the previously locally verified keyboard card-order correction. User explicitly waived independent reviewers and the ten full review cycles for this PR and confirmed all games ended; full CI remains required.

## Review
1. Correctness: selected candidate pair, not simply a gathered candidate, determines direct/TURN; uncertain or ambiguous selection is unknown.
2. Network observation: connection/ICE/gathering, candidate types, TURN configuration, bounded ICE error codes and RTT; these do not prove Wi-Fi filtering.
3. Media: receiver FPS, bitrate and resolution, based on inbound RTP counters; no false zero for missing data, reset counters, disabled/reveal-off media or unsupported stats.
4. Host workflow: tap the existing low-speed label, or host tools / screening menu; no new game header column.
5. Inclusion: readable diagnostic reason, dismiss button, focus handling and scrollable overlay.
6. Game fairness: no change to scoring, deadlines, admission or answer paths.
7. Privacy: in-memory host-only samples, no candidate addresses, SDP, credentials, persistent storage, extra server messages or external calls.
8. Resilience: bounded single concurrent stats request per peer, sanitize and discard old generations, stale stats suppressed; no impact on reconnection.
9. Visual/audio: overlay only; existing camera, effects and music rendering unchanged.
10. QA: diagnostic synthetic observation cases repeated 10 cycles; add browser checks for clickable JPEG diagnosis; existing camera and keyboard contracts retained.

## Evidence
- Diagnostic synthetic checks: 10/10 cycles, distinct counter deltas; test direct/TURN/TLS, candidate ambiguity, missing metrics, idle/reveal, ICE failure/disconnect, timeout, decoder vs renderer, privacy, bounded polling.
- TypeScript and Vite passed locally; camera transport, 100 camera recovery checks and keyboard static contract passed. Browser binary unavailable locally; full Chromium and Worker CI required.
- Previous local keyboard review: docs/admin-keyboard-order-review.md.
- Known gap: host observations cannot identify specific phone, router or ISP failure definitively. TURN remains unactivated; no billing or secret changes. No claim of actual device connection success or ten full UI review cycles.
