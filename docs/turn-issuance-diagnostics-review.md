# TURN issuance diagnostic — release review

Base: ffc3da931f10e3a8837d61dfdbdcdbc9f6a92105. User confirmed no game running and explicitly waived independent review and ten full review cycles for this PR only, retaining CI-before-release.

Observation: the affected device shows JPEG, ICE checking, no selected path, host/srflx candidates, and TURN unavailable after the user registered two secrets. The cause of missing relay credentials is not yet known.

| Perspective | Finding / change / verification |
|---|---|
| Fun and pacing | No game mechanics or timer changes. |
| Comprehension | Separate host and participant issuance labels; explain HTTP failure without guessing cause. |
| Inclusion | Existing scrollable modal and close action retained; browser contract checks both labels. |
| Theme | Existing styling retained; no layout redesign. |
| Host/player | Authenticated role/room scope unchanged; participant shares only sanitized status in offer. |
| Correctness | Classify missing, invalid, HTTP, timeout, network, malformed provider responses and successful issuance; mocked cases run locally. |
| Resilience | Provider/client timeout 5/7s, preserve STUN/JPEG and retry cache; camera transport and rejoin regression passed. |
| Audio/video | No media or audio changes; native browser frame test retained in CI. |
| Security/operations | No raw provider body, keys, credentials in diagnostic; preserve trusted URLs, room authorization and expiry; tests passed. |
| Regression/QA | Camera transport/diagnostics, game-end suite, TypeScript and production build passed locally; native browser and Worker integration CI required. |

Single source review and targeted local verification; independent reviewers and ten full cycles were not performed under the explicit one-PR exception. Real TURN issuance, Wi-Fi relay selection and Samsung device playback remain unverified. No production credentials or billing changes.
