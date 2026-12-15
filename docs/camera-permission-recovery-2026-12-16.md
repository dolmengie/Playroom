# Camera permission recovery — 2026-12-16

## Before-change review (10 perspectives)
1. Preserve the requirement that a camera permission rejection blocks new participant registration; an absent or unavailable camera remains eligible.
2. On denial, distinguish persistent browser permission from app-level entry state. A site cannot override the browser's stored block.
3. Explain how to change site/app permissions in a persistent, actionable screen rather than the existing four-second error toast.
4. Native fullscreen can hide the browser's site information controls. Exit fullscreen only for permission recovery and restore ordinary fullscreen behavior after successful entry or leaving the join flow.
5. Retry only on explicit interaction, not on a timer, page focus, or a render.
6. Preserve selected room, team and member names during denial and retry; do not call the join API before camera authorization completes.
7. A browser permission prompt can remain unresolved. Provide cancellation and a bounded wait without leaving the entry lock active.
8. A timed-out or cancelled camera operation may resolve late. Dispose of the stream and prevent stale registration or leaks.
9. Preserve wide front camera selection, no-crop constraints, optional zoom and no transmission before result reveal.
10. Test responsive dialog layout and normal participant, host, existing camera, result and other game functions.

## Review/improvement record
| Pass | Finding and change | Verification |
|---|---|---|
| 1 | The existing rejection only showed an expiring toast. Added a persistent permission recovery dialog with manual browser/device permission instructions. | Browser denial remains on join screen beyond four seconds, no registration. |
| 2 | Fullscreen concealed browser controls. Added a permission-specific suspend/resume path, including in-flight fullscreen races and Safari exit fallback. | Actual Chromium native fullscreen exited on rejection, remained exited during trusted retry, resumed on next trusted action after successful registration. |
| 3 | A cached block will not cause another permission prompt. Added one explicit retry action; do not auto-repeat permission requests. | Mocked denial twice and then permission grant, exact request counters; no new requests after waiting. |
| 4 | Recovery should retain selections. Kept room/team/member data unchanged and gated the server join behind a successful fresh camera check. | Browser selected members stayed checked; denied/cancelled attempts issued zero join API requests; successful entry issued exactly one. |
| 5 | Unanswered native permission promises can leave the entry lock busy. Added 25-second bounded initial wait, explicit cancel button and deterministic lock cleanup. | Timeout and cancellation tests; UI submit enabled after cancellation. |
| 6 | Native requests are not themselves cancellable, so late streams could stay active. Dispose of late streams; clean already-opened streams on cancellation. | Automated late-grant cases and actual canvas video tracks in Chromium stopped after cancelled request. |
| 7 | A slow second lens or zoom must not prevent admission with a working camera. Bounded optional operations; preserve front-camera selection and disable tracks immediately until result reveal. | Existing wide-angle test, optional timeout/cancel tests and real track disabled before reveal. |
| 8 | Ensure actual missing/broken camera remains distinct from block. Introduced typed recovery errors; preserve no-camera fallback and HTTPS behavior. | Existing camera-entry policy and 10 repeated scenario audits, including missing device, security denials and allowed camera. |
| 9 | A narrow phone can clip the permission dialog; keyboard focus needs protection. Added compact dialog, readable instructions, scroll fallback, focus trap and return focus. | Screenshot inspection at 320×570; 3 viewport browser checks, zero layout findings. |
| 10 | Release and regression gate. Extend existing room and layout regression scripts with repeatable camera tests. | TypeScript/Vite build succeeded; 100 automated permission recovery scenarios (10 passes × 10 perspectives), 6 focused browser layout/behavior checks, 7,500 existing count rounds, 12,000 UX checks and existing room/security tests passed locally. |

The 10 repeated audits are automated, not ten manual browser inspections. The Chromium test uses controlled permission responses and real local canvas video streams, not the user's phone's permission settings. Browser/OS-specific permission menus remain controlled by the user and cannot be opened or changed by the web app. The sparse local checkout lacks unchanged media assets, so the full asset/audio/browser release suite runs in connected GitHub CI.
