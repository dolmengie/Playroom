# Brain Survivor anime opening (24 seconds)
- 0–4 arrival: silhouette is present from the first frame; dolly in and reveal.
- 4–7 portrait: intentional low-angle close framing; face expression changes.
- 7–12 summon: six actual game motifs are revealed in sequence; arms rise.
- 12–16.5 orbit: layered foreground/background, orbital camera pan/roll and conducting pose.
- 16.5–20.2 impact: objects converge, speed lines, orchestral accent.
- 20.2–24 title: hero lockup and handoff to existing home.
- Shared audio time drives framing and effects; monotonic fallback for muted/blocked audio. Existing character rig is retained (2.5D, not a new 3D character model). No WebGL requirement for the new opening.
- Pathfinder and existing licensed recordings retained, continuous 24-second ending phrase, accent detection at 20.2 s. Build generates the WAV and cues.
- Browser test checks the actual soundtrack, arrival actor, shot progression, conducting pose, six objects and final handoff.

## Continuity review
- Removed angry climax expression; warm confident smile remains stable from silhouette to title.
- Camera is interpolated from shot keys, with the same face anchor across all framing, instead of discontinuous position/scale changes.
- Actor pose, arms, props, camera and accent share the audio clock. Arms rise before first prop and lower only after convergence. Six props have actual game names, separated in two columns before orbit. Trails converge below face; title emerges through the same glow.
- Deterministic blocking test samples camera and object bounds every 10ms at four viewports. Browser test checks the smile and conducting pose. Actual visual quality still needs playback review.

## Five-perspective review: overhead choreography
1. Acting: shared film rig and palm projection; objects originate from hands, rise and orbit overhead.
2. Camera: reserve upper frame for objects, shift head down in wide shots, retain close-up and smooth transition.
3. Space: orbital crown above both palms and face, depth ordering and visible trajectory trails.
4. Story: approach, smile, raise hands, summon, crown orbit, gather overhead, musical title accent.
5. Effects/audio: palm-linked light rays, overhead arcs, trails and impact glow share crown coordinates and soundtrack clock. Same licensed recording.
Tests sample 100 Hz at four viewport sizes and add a browser assertion against actual rendered palms. These check blocking, not subjective visual quality.

## Five-perspective V4: storytelling density and entrance
- **Story**: 14 named beats, including an opening gate, reveal, greeting, close portrait, invitation, three game-action pairs, orbit, surge, gather, release, title, finale. No extra duration.
- **Character**: deliberately replace the sliding walk with a planted stage entrance. Stable legs, wave, nod, invitation gesture, lift and gathering. No footstep SFX for non-walking action.
- **Camera**: push into the stationary host as doors part, portrait framing, pull back to the arena, surge and final lockup.
- **Visual detail**: three pairs of actual game mini-actions (rice toss/card shuffle, clock/balloon, dart/xylophone) in short angled comic cut-ins, while six physical objects remain overhead.
- **Music/effects**: re-cued gate and gesture effects, second surge, title reveal and final sparkle, preserving Pathfinder and 24 seconds. Browser checks six prop palm clearance and all three panels. Subjective playback quality not certified by coordinate tests.

## V5 ten-perspective review (18 real seconds, 24 virtual editorial seconds)
1. Opaque ivory/gold title, responsive line breaks and bounds. 2. Snap-scale title accent and expanding shockwave. 3. 25% shorter, 14 beats retained. 4. Planted host, single greeting. 5. Initial actor size fixed; camera environment moves. 6. Navy/gold grading and rim light. 7. Six physically lit Three.js game props, vector fallback on unsupported/slow GPUs. 8. Existing hand/crown projection retained. 9. Larger, shorter comic cut-ins. 10. Pathfinder continuous ending and retimed SFX, Canvas depth dust and shockwaves.
Browser assertions check opaque title and viewport fit; subjective visual quality still requires playback review.

## V6 five-game constellation and sequential title
Real duration 18 seconds; virtual 24. Five games (rice, cards, clock, target, xylophone) enter from five distinct screen zones; each remains visible and animated until shared convergence. Name appears at 14.4s and main title at 15.15s, aligned with existing score accent. 
Ten-point review: (1) title order independently clocked; (2) title impact scale only on main line; (3) five persistent objects, no disposable panels; (4) screen zones responsive; (5) larger object sizes; (6) existing overhead hand clearance preserved; (7) no walking or surprise face change; (8) 3D/vector renderer parity; (9) continuous audio clock, existing accent; (10) regression tests for visibility, title order, and viewport bounds. Subjective playback not certified.

Second review: wide-screen fifth object moved upward, reduced slightly, and given a side caption to prevent face overlap; actual animated rice/card/clock/target/xylophone details added to both renderers. Added introduction spacing and face-exclusion tests.

## V7 ten-point review: identity, animation grammar, rendering
Research: Toon Boom 12 principles (https://helpcentre.toonboom.com/hc/en-ca/articles/57087608774931-About-the-12-Principles-of-Animation), Animation Mentor (https://www.animationmentor.com/blog/tutorial-12-principles-of-animation/), Three.js WebGPU manual (https://threejs.org/manual/pages/webgpurenderer). Prefer existing WebGL/Three.js over a renderer migration; WebGPU alone does not improve art or timing. CSS/SVG for graphic typography and impact lines, real perspective camera for props, Canvas atmosphere retained. 
1. Host identity: cyan italic heavy lettering plus existing laugh portrait sticker. 2. Legibility: opaque text with bright edge and dark depth. 3. Staging: five existing positions preserved. 4. Game meaning: category, short title and specific mechanic in angled caption. 5. Anticipation/strike/settle: independently timed game cues, burst and subtle scale overshoot. 6. Secondary action: existing game-specific animation remains. 7. Spatial depth: perspective projection with compensated screen anchor and real Z depth/rotation. 8. Causal energy: remove two unexplained lines, use palm-centered local burst and object motion trails. 9. Continuity: retain five games until convergence, audio and title cues unchanged. 10. Regression: coordinate, spacing, hand clearance, title sticker/color/order assertions. This is a hybrid 2.5D/3D sequence, not a fully rigged 3D human or hand-drawn animated film.

V8 acting correction: neutral arrival, smile during greeting, focused neutral through challenge and gathering, short smile at completion. Hand glow only for three brief gesture accents, never continuous; other orbital lights retained. Existing title sticker remains smiling. Browser tests check focused expression and no hand glow during sustained orbit.

## V9 five-perspective alternative review
1. Narrative: compared sustained magic/conductor pose, no gesture, and short stage-host cues. Chose alternating single-arm game presentation, brief two-arm assembly cue, release, and a short closing gesture. 2. Anatomy: replaced 21-degree outward arms plus outward elbows with 9-degree upper arm and opposite 9-degree elbow (vertical forearm), constant arm length. 3. Causality: games enter as stage graphics, not magic from palms; five persist, host raises arms only as games converge overhead, lowers arms while orbit continues. 4. Effects: remove all palm bursts, random foreground embers, permanent speed lines and extra rings; retain object-specific impact and convergence/title effects. 5. Continuity: preserve audio, title, camera, five game identities; verify resting angles and cue duration, face/hand clearance and introduction spacing. Visual playback not yet certified.

V10 shoulder-driven character rig: old sleeve roots inside chest obscured shoulder action. Film-only rig uses visible shoulder cap, upper sleeve and forearm separately transformed at shared joint positions, cuff, 22/19 fixed segment lengths, small clavicle lift, chest rotation and delayed elbow response. Ordinary game mascot rig unchanged. Tests verify actual joint lengths and rendered sleeve motion. No new palm effects.

V11 ten-point acting review: (1) screen-space target shared by actor and object; (2) upper/lower quadrant angles calculated from actual shoulder position and viewport; (3) head anticipation before hand; (4) chest shifts toward selected game; (5) fifth top game gets bilateral cue; (6) face changes at narrative beats (neutral/smile/surprise), not constant grin or frown; (7) orbit attention follows overhead motion; (8) gathering uses inward shoulder/forearm cue; (9) object-local light responds to cue, no hand glow; (10) preserve five persistent games, title and score; test angular alignment at four viewport sizes. Existing frontal sticker is still 2.5D: head movement suggests direction, not true eye articulation or actual 3D face rotation.

V11 second review: launch path from indicated palm (midpoint for fifth) toward its existing stage slot, without palm glow. Final two arms close progressively as the games converge, rather than holding a stationary pose. Added launch-origin and closing-arm regression assertions.

V14 focused assembly: eyes close before the convergence, hands gather at chest then lift and draw inward as the five props spiral toward one growing core, no permanent palm glow. Fixed neutral head silhouette and constant image coordinates for the opening; feathered feature masks composite only eyes and mouth, closed smile eyes with neutral mouth for focus. Existing full-head game character assets unchanged. Numeric tests cover the focus timing and prop convergence; real-device visual review still required.

V17: use the original sulky asset's puffed cheeks and concentrated eyes only (no steam icons), then smile and wink using masked existing face features on the stable neutral silhouette. Complete all five prop convergences before success expression; one foreshortened right hand points toward viewer during wink, without glowing hands. Existing title and audio timing retained. Numerical and browser assertions added; visual quality remains subject to actual playback.

V18: remove wink and pointing. Effort begins at editorial 15.25s, lasts until 19s (2.81 real seconds). Joint-level bounded strain tremor, planted feet, slower accelerating spiral. Last prop finishes before editorial 19s; one expanding golden-white screen flash and shock ring, host name at 19.48, existing title impact at 20.2. Additional licensed impact at editorial 19s and tension sound; music remains unchanged. Reduced motion lowers exposure. Numeric and browser assertions added; actual device visual playback still needs verification.

V19 eyebrow fix: the previous effort eye ellipse started at y=140 and intersected both eyebrows, leaving the neutral eyebrows visible above the donor's eyebrows. Align the sulky source upward 7px and left 1px, and use one continuous softly feathered mask covering forehead/brows, eyes, cheeks and mouth, instead of two overlapping elliptical masks. Preserve the neutral silhouette, hair, ears and chin. Browser regression verifies a single aligned effort image. V18 CI succeeded (49117784924). Actual rendered eyebrow appearance still needs visual confirmation.
