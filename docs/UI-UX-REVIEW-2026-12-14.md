# UI/UX review — 2026-12-14

Scope: all 20 games, three rounds, host and team views. Keep the champagne Christmas theme and existing 10-second answer window.

## Ten code-review and improvement stages

1. Actual ringtone build dependency fallback and asset validation.
2. Tutorial example consistency (night visitor, shape and answer labels).
3. Role-specific briefing (host demonstrates, teams receive observation and submission instructions).
4. Direct answer validation, progress and submit-state wording.
5. Clear dance sequence choices and proof frames.
6. Fish lanes, complete puzzle slices, reconstructed proof, stepping-stone grid, target labels.
7. Tutorial pause/resume offset and real playback indicators.
8. Responsive host clue retention and participant briefing layouts.
9. Readability, selection contrast, keyboard focus, reduced motion and compact controls.
10. Regression test expansion including landscape participant cases.

## Twenty code/data checks, repeated for ten seeds

1. Catalog coverage
2. Prompt clarity
3. Observation and action
4. Independent tutorial
5. Tutorial answer consistency
6. Choice uniqueness
7. Valid answer index
8. Independent actual answer
9. Input mode
10. Valid input acceptance
11. Invalid input rejection
12. Input guidance and progress
13. Choice presentation
14. Answer display and proof
15. Question timing
16. Audio distinction and timing
17. Briefing phase order
18. Replay timing
19. Role and clue layout contract
20. Readability and accessibility contract

The script verifies 600 cases and 12,000 assertions when successful. These are code/data checks, not ten full hands-on browser walkthroughs. Existing viewport checks remain part of CI; deployed device testing and actual sound quality still need verification.
