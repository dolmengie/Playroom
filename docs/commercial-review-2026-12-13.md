# Brain Survivor commercial readiness review
Source audit of all 20 game definitions, scenes, host and participant flow, room server and prior build checks. Previous CI passed; new build and real device acceptance are separate.

## Game-by-game review
| Game | Findings and changes |
|---|---|
| Rice thief | Existing toss, catch, eat and animated swapping; retained because behavior depends on exact positions. Shared explanation added. Needs live visual timing review. |
| Spot difference | Emoji tiles remain; shorter escalating observation windows. Needs illustrated scenes, not stock emoji. |
| Missing card | Six to eleven cards; existing reveal/hide retained, new card styling. Needs broader randomized deck. |
| Night visitor | Suspect appearance now depicts hat and badge; shorter observation. Needs varied clues. |
| Balloon pop | Incorrect counting game replaced with ordered burst animation and direct numbered input, 4/5/6 pops among 6/8/9 balloons. No choices/sequence sent during answering. |
| Count fish | Moving fish with 9/13/18 entries, precise scene timing. Needs more natural swimming animation. |
| Ringtone | Existing comparison sounds and independent audio tests; intro clarifies rule. Needs listening trial in noisy room. |
| Number combo | Increased to 6/8/9 digits; synchronized display. Needs true free entry in follow-up. |
| Clock | Shorter observation; existing clock geometry retained. |
| Watermelon | More black and white seeds; shared scene design. |
| Target | Shorter observation; existing geometry and score legend retained. |
| Xylophone | Existing comparison audio; intro, no BGM interference. |
| Fart count | Moved to auditory category; intro. Needs audience sound-level trial. |
| Can-can | Shorter time, synchronized motion. Needs animation quality review. |
| Sprint | Distinct jersey colors, lane markings and synchronized motion. Needs more natural finish and camera framing. |
| Stepping stones | Longer paths and wider board; stone depth, exact time. |
| Dance dance | Existing increasing motion count; synchronized motion. Needs choreographic polishing. |
| Shapes | Shorter observation; shared tile style. Needs richer rule variety. |
| Picture puzzle | Shorter observation; shared layout. Needs varied artwork. |
| Who is it | Actual visual hat/badge instead of duplicated emoji captions. Needs more randomized suspects. |

## Shared UX and commercial gates
- Five-second synchronized explanation before each timed question; compact round/difficulty title, one rule, countdown. Server controls phase transitions and pause/reconnect.
- Preserve host-only screening and 10-second answer deadline; no camera required. Participant sees progress and answer controls only, not duplicate scene; server strips scene/swap data from participant state and game details from public room lists. Separate scene background and remove location labels, lighten opaque panels, simplify memory placeholder.
- New independent server tests for balloon validation and intro transition; browser coverage for intro and keypad at five viewport sizes.
- Remaining gates: real multi-device run, visual art direction and asset production, randomized questions and score/session security, accessibility (especially sound/visual alternatives), network/load tests, browser-specific fullscreen and permission behavior, privacy/security review before public release. Not a certification of production readiness.
