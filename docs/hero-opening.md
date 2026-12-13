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
