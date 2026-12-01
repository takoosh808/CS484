# WRS Alignment

How the prototype follows **version 2.0** of the Phase II WRS, outside the numbered requirement tables. For FR and NFR status, see the [requirement coverage table](requirements-coverage.md). **No WRS file was changed.**

## What the WRS describes and what the prototype does

| WRS section | Describes | Prototype | State |
|-------------|-----------|-----------|-------|
| 1.2, 1.3 | Hands-free voice use | Optional hands-free listening that acts only on whole commands | Shown. Turning it on takes two checkboxes, and the browser may ask for permission. Not tried with a real microphone |
| 1.3 | Guide users to the last known point when positioning fails | Names the last known point. Gives no directions to it | **Differs on purpose** (see below) |
| 4.1.1, S1 | Announce the current position when available | Says a position estimate and waits for confirmation | Simulated |
| 4.1.1, S2 | Choose a room or saved location | **Saved places** appears once a place is saved | Shown |
| 4.1.1, S3 | Choose stairs or elevator | Offered for each floor change | Shown |
| 4.1.1, S4 | Spoken arrival, optional vibration, offer to save | **Save this place** on arrival | Shown on arrival screens. The routine tracking test and demo end differently |
| 4.1.2 | Five vibration patterns | All five, drawn on screen | Simulated |
| 4.1.3 | Grant only required permissions | Guidance needs none; microphone and camera are optional | Shown |
| 4.1.3 | Choose an available building map | **Getting started** offers the one demo map | Shown with one map only |
| 4.1.3 | Set up a preferred audio or haptic mode | Audio and vibration, audio only, or vibration for turns | Shown. Vibration is drawn on screen |
| 4.1.3 | VoiceOver or TalkBack on the selected platform | Desktop web only | **Not done** |
| 4.1.3, 3.2.4 | Optional contacts that the user authorizes | Only allowed contacts are offered or contacted | Shown with two made-up contacts. Contacts cannot be added or edited |
| 1.2 | Caretakers can configure when needed | A caretaker can help with settings; the user approves | Shown within the settings scenario |
| OP-08 | Suggestion requested or at a configured time | **Get suggestion**, or an optional 8:45 alert | Simulated clock; one time only |
| OP-21 | Explain limits at onboarding or when help opens | Getting started, starting screens, and help | Shown |
| 4.2 | Acceptance tests T01 to T08 | All eight are scenarios; T07 is manual | T07 needs a retest |

## The last known point

Objective 1.3 says to handle positioning failures "by guiding users to last known point". Other parts of the WRS say the opposite:

- **FR-9:** suspend turn-by-turn instructions until a trusted position or safe fallback is available.
- **NFR-7:** suppress potentially inaccurate turn prompts.
- **Section 2.1 and 4.1.3:** stop precise turn instructions and explain the interruption.

Directions back to a point must start from where the user is now, which is the thing THEIA does not know. The prototype therefore names the point and says it may be out of date. **Suggested WRS change:** reword objective 1.3 to "tell users the last known point and stop precise directions".

## WRS issues to fix before submission

Seen in the version 2.0 file on `main` after the contents-list update.

| Where | Issue |
|-------|-------|
| Objective 1.3 | Conflicts with FR-9 and NFR-7, as above |
| Goal diagrams | G1 omits FR-1 and FR-4, G2 omits FR-3, G3 omits NFR-6, G4 omits FR-1, FR-4 and NFR-5, and G5 omits FR-12 and FR-13, compared with section 5.1 |
| Sections 5.1 and 5.2 | Give different goals for some requirements, such as FR-3. Section 5.2 uses broad groups |
| EXP-1 and EXP-2 | Mean one thing in the G1 diagram and another in Figure 10 |
| Obstacle table | Links a missed obstacle (O2) to NFR-7, which is about an unknown position |
| Spelling | "Deteccting", "anounce", "imparied" |

## Behavior with no requirement

Repeat and stop; approving a new route around a blockage; choosing a floor in the elevator or on the landing; saying a voice command twice; and the real sensor panel. Saved places appear only in the screen table in section 4.1.1.
