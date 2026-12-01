# T07: Screen Reader Check

**WRS scenario:** Navigate core flow through screen reader.
**Expected:** Destination, instructions, and cancellation accessible.

This is a manual test. A person using a screen reader must run it. It checks this desktop web prototype only, so it says nothing about VoiceOver or TalkBack on a phone.

**Status: passed.** The team lead reported on November 30, 2026 that every step passed, and reported it passed again after the microphone and sensor panel were added. The tester name, screen reader, and browser versions have not been recorded. Add them below before submission.

If the app changes again, retest it.

## Setup

1. Run the app (see the prototype README) and open it in Edge or Chrome.
2. Select **Reset demo**, then choose **T07. Screen reader check**.
3. Clear **Spoken output**, so the app does not talk over the screen reader.
4. Start a screen reader:
   - **Windows Narrator:** press Windows + Ctrl + Enter.
   - **NVDA** (free): start it from the desktop or Start menu.
5. Use the keyboard only. Do not look at the screen if you can avoid it.

You will need to choose events in **Simulation controls** to move the story forward. A second person can do this, so the tester can concentrate on the phone.

## Steps

Mark each step **Pass** or **Fail**. For a fail, write what you heard.

| # | Do this | What should happen | Result | Notes |
|---|---------|--------------------|--------|-------|
| 1 | Use the **Skip to the phone** link | Focus reaches the phone | Pass | |
| 2 | Read the first screen | You hear the question about your starting point and each button name | Pass | |
| 3 | Choose **Main entrance** | The new question is announced without searching for it | Pass | |
| 4 | Choose **Room 140** | You hear the destination and the request to confirm it | Pass | |
| 5 | Choose **Change room**, then choose **Room 40** | You can correct the destination | Pass | |
| 6 | Choose **Yes, correct**, then **Start guidance** | You hear "Walk ahead 10 steps, then turn left" | Pass | |
| 7 | Trigger **Stevie reaches the corner** | "Turn left now" is announced on its own, without moving focus | Pass | |
| 8 | Choose **Repeat** | You hear the current instruction again | Pass | |
| 9 | Trigger **Location becomes uncertain** | You hear that guidance is paused | Pass | |
| 10 | Choose **Stop guidance** | You hear that guidance has stopped | Pass | |
| 11 | Choose **Plan a new trip**, pick a room, then **Cancel** at **Route ready** | Cancel is easy to find and its result is announced | Pass | |
| 12 | Type a command in **Type what you would say** and press Enter | The field has a name, and the reply is announced | Pass | |
| 13 | Throughout | No instruction is announced twice, cut off, or skipped | Pass | |
| 14 | Throughout | Focus never disappears or jumps somewhere unexpected | Pass | |

## Record

| Item | Entry |
|------|-------|
| Tester | |
| Date reported | November 30, 2026 |
| Screen reader and version | |
| Browser and version | |
| Overall result (Pass / Fail) | Pass (reported by the team lead) |

Record every failure, even if it is later fixed. Retest after a fix and add a new row to the notes.
