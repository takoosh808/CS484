# Requirement Coverage

How the prototype addresses each requirement in the Phase II WRS.

## How to read the status

| Status | Meaning |
|--------|---------|
| Built | The behavior really works in the prototype, within a desktop browser |
| Simulated | The behavior is demonstrated, but the real-world part is faked |
| Differs | Demonstrated in a way that deliberately differs from the requirement's wording |

No status means the requirement has been validated for real-world use or with blind and visually impaired users.

## Functional requirements

| ID | Requirement (short) | Status | Where to see it | Limits |
|----|---------------------|--------|-----------------|--------|
| FR-1 | Choose a destination by voice or controls | Built | Classroom trip; **Allow voice input**, then **Talk** | Buttons and typing always work. Voice uses the browser's speech recognition, which may need the internet. Automated checks use a stand-in recognizer. The team lead reported that voice input worked with a real microphone. |
| FR-2 | Determine location and guide to the destination | Simulated | Classroom trip | The position comes from presenter events. |
| FR-3 | Calculate routes and let the user choose | Simulated | Elevator or stairs choice | Routes are written in advance. Nothing is calculated. |
| FR-4 | Step-by-step audio directions and arrival | Built | All walking scenarios | Uses the browser's speech output. |
| FR-5 | Detect obstacles and notify | Simulated | Blocked hallway, T02 | Nothing is detected. Vibration is drawn on screen. |
| FR-6 | Floor guidance based on preferences | Built | Settings, More settings, Floor route; classroom and T01 | The preference highlights a choice. The user still decides. |
| FR-7 | Notify on request or after unresponsiveness | Differs, Simulated | Lost visitor, T05 | Contacts a chosen support contact, not emergency services. The no-answer timer applies to possible falls. |
| FR-8 | Record routines, import schedules, suggest next actions | Built, Simulated | Routine suggestions demo | The schedule is a fictional sample. Suggestions follow two simple rules and never start guidance. Arrivals are recorded only with tracking on. |
| FR-9 | Suspend directions when position is uncertain | Simulated | Every walking step, T03 | The presenter decides when location is lost. |
| FR-10 | Report camera and motion sensor availability | Built, Simulated | **This computer's sensors** panel; type **sensor status**; T02, T05 | The panel reports this computer's real camera, microphone, and motion status. Automated checks use fake devices; the team lead reported that the real camera and microphone worked. The team lead's laptop has no motion sensor. The states in T02 and T05 are chosen by the presenter. Real results never change simulated events. |
| FR-11 | Use a saved map offline and state its limits | Simulated | T04 | Nothing is downloaded or cached for the test. |
| FR-12 | Request help and report the result | Simulated | Lost visitor, T06 | No message is sent. |
| FR-13 | Confirm or cancel after a possible fall | Built, Simulated | T05 | The countdown is real. The fall is not. The wait is chosen each run and not saved. |
| FR-14 | Opt in to routine history; disable and delete it | Built | T08, Routine suggestions demo | The server refuses to record while tracking is off. |
| FR-15 | Label simulated events | Built | Label on every phone screen | The label names location loss, obstacle, fall, network loss, or help request. |

## Non-functional requirements

| ID | Requirement (short) | Status | Where to see it | Limits |
|----|---------------------|--------|-----------------|--------|
| NFR-1 | High contrast meeting applicable WCAG 2.1 AA | Built | Whole app | Black and white only. Contrast and a few other criteria are checked below. This is not a full WCAG audit. |
| NFR-2 | Adjustable text and screen reader compatibility | Built | Text size setting, T07 | Text goes to 150% in the app. The team lead reported that T07 passed; the screen reader and browser are not recorded. No VoiceOver or TalkBack test. |
| NFR-3 | Essential information by audio and haptics | Simulated | All walking scenarios | Vibration is drawn on screen. The Phase I patterns define none for a paused or straight-walking message, so those are audio only. |
| NFR-4 | Core functions use local data without a network | Built | Any slide scenario | A loaded page keeps guiding without the network. Reloading, saving settings, and history need the local server. |
| NFR-5 | Adjustable volume, frequency, and preferences | Built | Guidance settings | Standard repeats says a walking instruction once more after 10 seconds. Turns and warnings are never repeated on a timer. |
| NFR-6 | Responsive emergency and offline interactions | Built | Get help while walking; response times | Help needs the network. No numeric limit has been approved. |
| NFR-7 | No wrong turns when position is unavailable | Simulated | T03 | Depends on knowing when the position is wrong. |
| NFR-8 | Report unsupported sensors; keep other functions | Simulated | T02, T05 | Sensor states are chosen by the presenter. |
| NFR-9 | Sharing and recording off until consent | Built | Help confirmation, T08 | Location sharing is chosen for each request. |
| NFR-10 | No contact from a simulated fall without confirm or cancel | Built | T05 | The request itself is simulated. |
| NFR-11 | Distinguish simulated, attempted, delivered, and failed | Simulated | Help screens, T06 | "Connected" is the delivered state. |
| NFR-12 | Describe limits and give a health-data notice | Built | Notice on each starting screen; say "safety notice" | The HIPAA wording is **pending legal review**. |
| NFR-13 | Measure latency with environment and method | Built | Response times panel; [results](NFR-13-latency.md) | Numeric pass limits need team approval. |

## WCAG checks run for NFR-1

| Check | WCAG 2.1 criterion | How |
|-------|--------------------|-----|
| Text contrast | 1.4.3 | Computed in the browser for visible text |
| Reflow at 320 CSS pixels | 1.4.10 | No sideways scrolling |
| Browser zoom to 200% | 1.4.4 | Half-size window, no sideways scrolling |
| Control names | 4.1.2 | Accessibility tree has no unnamed controls |
| Keyboard use, core flow | 2.1.1 | Choose a room, start, stop, and restart with the keyboard |

## Where the requirements disagree with the prototype

| Topic | Prototype behavior | Document to update |
|-------|--------------------|--------------------|
| Who is contacted | A chosen support contact | FR-7 says emergency services; the Phase I manual says emergency contacts |
| Lost location | Guidance stops, with no return to the last known point | Phase I issue DI-1, objectives, and manual |
| Repeat and stop | Both work | No requirement covers them |
| Rerouting around a blockage | Needs the user's approval | No requirement covers it |
