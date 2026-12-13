# V12 full application review — first ten scoped passes

Scope: welcome retained, home/create, team join, host game menu, 20 game definitions and shared scenes, host screening and reveal, participant answers, network/camera and visual system. This is one source-audit cycle divided into ten passes, not ten complete visual QA cycles. Existing V11 CI succeeded. Full device and subjective visual review remain open.

| Pass | Finding | Implementation | Check |
|---|---|---|---|
| 1 | 중복 방 생성·입장 요청 및 카메라 권한 대기 | 요청 잠금, 팀 중복 검증, 카메라 선택 입장 후 비동기 처리 | entryLock, finally, cameraEpoch |
| 2 | 메인에서 네트워크 오류와 빈 목록 구분 불가 | 목록 폴링 중첩 제거, 실패 상태 표시, 생성 버튼 잠금 | roomsFailed/inFlight |
| 3 | 팀원 선택 이전에 입장 버튼 활성화, 카메라 의사 확인 부족 | 선택 완료에 따라 활성화하고 카메라 체크박스 제공 | join-submit disabled 조건 |
| 4 | 사회자 메뉴 게임 수 및 사용 가능 상태 불명확 | 주제/전체 게임 수 표시, 비활성 정의 반영, 카드 그래픽 통일 | 6개 분류/20개 정의 |
| 5 | 문제 시작 전 정보 위계 부족 | 20게임 공통 설명 화면에 규칙 제목·시작 카운트 디자인 강화 | RoundIntro 공유 적용 |
| 6 | 게임 연출 공통 화면의 시각 스타일 혼재, 달리기 화난 얼굴, 동작 빈 배열 오류 | 게임 아트 상태 표기, 달리기 표정·결승선, 안전한 춤 시간 계산 | 20게임 렌더러 공유 및 기존 게임별 테스트 |
| 7 | 참가자 답변 마감/확정 상태와 결과 피드백 | 임박 시간 강조, 제출 완료 문구, 팀 결과 제목 | player-qtop/data-urgent, submitted |
| 8 | 연결 끊겼거나 답변 만료 시 명령 처리 | 중요 사회자 조작과 참가자 선택의 상태 가드 강화 | connected/status/seconds 검사 |
| 9 | 카메라 결과 영역 긴 이름과 선택 상태 | 좁은 화면 캡션 최소 폭, 카메라 요청 중 재클릭 방지 및 방 이탈 정리 | 카메라 epoch와 캡션 보호 |
| 10 | 오프닝과 메인/사회자/참가자 디자인 분리 | 남색·금색·청록 디자인 토큰, 타이틀/헤더/메뉴/답변/카메라 공통 테마 적용, 모션 제한 | 마지막 스타일 시트 및 기존 레이아웃 보존 |

No game rules, answer timing, score values or title choreography changed intentionally. Camera consent is opt-in before entry, requested asynchronously after entry. Existing browser tests extended for input gating and optional camera. All twenty game-specific bespoke art upgrades remain a follow-up, not certified.

## Second source-review cycle: game-specific art and answer clarity
Clock metallic rim, fish depth shading, watermelon lighting, target arrow flight and separated repeated-score impacts, comparison differences highlighted after reveal, designed playing cards and back, richer puzzle artwork, safe stepping-stone timing and reveal, audio completed-state styling, clues labeled. No score or answer change. Added worst-case repeated target impact spacing test. Not a complete visual review of every game; browser build still separate.

## Scoped passes 3–6
3 motion: shared seeded shuffle motion with two depth lanes and no CSS interpolation lag, race easing and dance action beats; natural expressions. 4 composition: runner distance aligns with 0–100m track and dancer positions labeled; round intro mascot contact shadow. 5 staging: pose once for introduction, clear countdown and round-specific keyed scenes. 6 lighting: stage shadow, fish shading and restrained background; prior individual art changes retained. Deterministic motion tests added; not full manual visual certification.

## Scoped passes 7–10
7 sound: phase cues fire once per round/phase; pause/resume no longer duplicates cues, countdown ticks deduplicated; existing auditory-game BGM silence retained. 8 synchronization: server-local deadline correction stable across repeated broadcasts, opaque round-instance token rejects stale answers without exposing random seed, camera video track disabled outside reveal while connection warms, departed peer cleanup. 9 exceptions: confirm leave, cancel outdated dialogs, explicit paused participant message, server rejects fewer than two normalized teams, ended-room reconnect cannot revive paused state. 10 integrated QA: added all 20 player answer controllers at narrow portrait and desktop in browser test; retained six host viewport tests and all 20 game solver tests; server timing and stale-message assertions. Actual full real-device visual/audio acceptance and ten independent exhaustive audit cycles still not complete. Camera video track disabled outside reveal, not a promise that the device camera indicator turns off while preconnecting.

### Build follow-up
Passes 3–6 CI completed successfully: 480 independent game cases, 9,797 motion samples, 14 room end scenarios, 9 audio rounds, 671 browser viewport checks, zero layout findings (run 49111932552). Passes 7–10 CI initially failed at TypeScript compilation because host session teamId is optional; explicit guard added. Also added one retry for BGM download timeouts. New build pending; no claim of full completion until verified.

## V13 user-visible UX correction
Two complete fruit-shop images replace grids of cards; prompt moved before game art across all 20 games. All 20 receive separate sample data and real scene preview; 10-second intro, example answer then real task. Rice stage uses floor, foot shadow and nearby numbers. Local original BGM fallback generated on build when original recording unavailable; licensed recording still preferred. Welcome title measurement corrected using actual bounding rect and font readiness. Latest prior build failed cinematic alignment; source changes and added checks require CI. No claim of ten full independent visual review cycles.

### V13 additional review: sample timing and audio, actual two-picture grouping, fixed character aspect and grounded numbers, question prominence and all-game tutorial checks. Audio examples use two short actual reference clips through existing audio engine on host only; lobby music stays silent during these. Added regression for no-tap lobby BGM handoff and 60 tutorial layouts. Prior independent source audit was not equivalent to real play. Ten UX perspectives applied here but ten full independent cycles have not been performed.

## V15 stage-led briefing and on-scene guidance (one source review, ten checks)
1. Separate explanation and start slates. 2. Server clock includes slates, real game time unchanged. 3. Real demo occupies full width. 4. Example question is the title. 5. Teach one actionable instruction, then show the sample answer prominently. 6. Rice event cues in the scene, non-obstructing upper band. 7. Keep answer timer and team submission count in one HUD. 8. Host and participant share same briefing timing. 9. Pause, resume and reconnect use server deadline. 10. Added browser slate order/layout and timing checks. Previous V14 test failure was caused by delayed elbow still settling at the 19-second rest assertion; adjusted release and corrected outdated neutral-face test. This is not ten full independent visual QA cycles.

V15 follow-up: review of initial render after changed deadline/reconnect, pause precision, animation reset at phase transition, instruction position, small landscape, participant intro height, answer action text, redundant metadata, stage timer margin and browser readability. Moved teaching cue above the visual, removed the repeated actual prompt from the example answer, use precise remaining time, and verify ten different timer sampling patterns. These are two source review cycles plus targeted ten-pattern timing checks, not ten independent full-app visual reviews.

Build follow-up: initial V15 TypeScript build reported an inferred string for the briefing stage. Explicit discriminant union restores exhaustiveness and allows GamePhaseSlate to receive only explain/start. The complete previous opening regression passed 232,535 assertions in an independent JS execution; briefing timeline 16,584 samples across ten refresh patterns passed. Latest CI still needs verification.

V16 round pacing: first round alone has the 13-second explanation sequence. Rounds 2 and 3 have only the 1.3-second start slate with difficulty. Shared server/client timing, unchanged actual game deadline, host controls and player flow. Added server round-2 duration and both later-round slate tests. V15 CI passed (49115002498).

V20: remove all three manual camera buttons from participant waiting/reveal/confirmation screens. Camera is offered at join by default with opt-out and browser permission; WebRTC already retries automatically. Track enabled only during team reveal/confirmation, no-camera silhouette remains. Regression checks optional entry choice and absence of post-entry buttons.

V21: remove the app-level camera selection entirely. Successful participant entry always initiates the browser camera request asynchronously; no manual camera button or opt-out checkbox. Native browser permission remains mandatory, and missing/denied cameras do not prevent participation. Existing reveal-only video track gating and automatic WebRTC reconnection remain intact. Browser regression simulates a denied camera and verifies exactly one automatic request after joining, no requests before joining, and no manual controls.

V22 camera permission gate: move getUserMedia before participant registration. Explicit refusal/dismissal/security denial blocks the join and explains required permission; absent/unsupported/busy or unreadable devices use the silhouette fallback, unknown errors fail closed. Browser permission cannot be bypassed and a web client cannot independently attest hardware absence to the server. Prepared tracks stay disabled until team reveal and are stopped if room registration fails. Removed outdated optional-camera copy. Browser regression checks rejection sends no join request, then missing camera permits joining; pure policy tests cover known browser errors and successful track preparation. V21 CI passed (49118794791).

V23: explanation slate 3 seconds, unchanged 10.5-second sample demonstration, start slate 5 seconds with visible 5–1 countdown. First-round briefing 18.5 seconds, later rounds 5 seconds only. Shared server timing preserves actual problem duration and synchronized countdown for host and participants, including pause/reconnect. Added deadline and browser countdown assertions. V22 CI passed (49119169582).

V24 participant expression polish: use the actual smile asset during lobby, connection wait, pause and answer reveal; friendly thinking during problem viewing even in the final three seconds; cheer only for correct teams at team reveal, otherwise smile. Keep answer controls free of extra mascot art, preserve camera and intro behavior, and use supportive incorrect-answer text. Browser checks cover ten expression states across all existing viewport sizes. V23 build succeeded (49119785381).

V25 camera latency: negotiate at entry with a pre-gathered ICE pool; ignore duplicate offer requests during the initial negotiation, retry failed peer paths sooner, warm a local video sink while its track is disabled, and relay the first fresh frame immediately on reveal without waiting on direct ICE. Receiver recognizes video frames via frame callbacks and media events plus a 120ms safety poll instead of a 350ms poll. Low-rate relay cadence 180ms until direct video confirmed. Keep track disablement and relay reveal gates, never transmit participant images outside reveal. Mobile hardware wake-up and actual network delay still require real-device verification; STUN-only direct connectivity still depends on NAT/network.

V26: host-only audible count at each 5–1 transition, final count higher-pitched, using existing unlocked show sound and volume. No duplicate beep when countdown pauses/resumes, no additional time. Prepare text replaces redundant game title on start slate. Capture requests native no-crop mode, optionally switches only to explicitly labelled front wide-angle device and applies minimum supported zoom; no rear-camera switch. Camera tiles show full frame via contain for WebRTC and relay. Optical field of view remains dependent on browser/hardware, not a digital zoom-out guarantee. V25 CI passed (49120550149).
