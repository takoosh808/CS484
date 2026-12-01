# T07: Screen Reader Check

**WRS scenario:** Navigate core flow through screen reader.
**Expected:** Destination, instructions, and cancellation accessible.

This is a manual test. A person using a screen reader must run it. It checks this desktop web prototype only, so it says nothing about VoiceOver or TalkBack on a phone.

**Status: retest required.** The app changed after the last run: the first screen now states a position estimate, arrival offers to save the place, and spoken output starts off.

**Earlier result:** the team lead reported on November 30, 2026 that steps 1 to 14 passed, and passed again after the microphone and sensor panel were added. The tester name, screen reader, and browser versions were not recorded.

## Setup

1. Run the app (see the prototype README) and open it in Edge or Chrome.
2. Select **Reset demo**, then choose **T07. Screen reader check**.
3. Check that **Spoken output** is clear. It starts off, so the app does not talk over the screen reader.
4. Start a screen reader:
   - **Windows Narrator:** press Windows + Ctrl + Enter.
   - **NVDA** (free): start it from the desktop or Start menu.
5. Use the keyboard only. Do not look at the screen if you can avoid it.

You will need to choose events in **Simulation controls** to move the story forward. A second person can do this, so the tester can concentrate on the phone.

## Steps

Mark each step **Pass** or **Fail**. For a fail, write what you heard.

| # | Do this | What should happen | Result | Notes |
|---|---------|--------------------|--------|-------|
| 1 | Use the **Skip to the phone** link | Focus reaches the phone | | |
| 2 | Read the first screen | You hear the position estimate, the question about your starting point, and each button name | | |
| 3 | Choose **Main entrance** | The new question is announced without searching for it | | |
| 4 | Choose **Room 140** | You hear the destination and the request to confirm it | | |
| 5 | Choose **Change room**, then choose **Room 40** | You can correct the destination | | |
| 6 | Choose **Yes, correct**, then **Start guidance** | You hear "Walk ahead 10 steps, then turn left" | | |
| 7 | Trigger **Stevie reaches the corner** | "Turn left now" is announced on its own, without moving focus | | |
| 8 | Choose **Repeat** | You hear the current instruction again | | |
| 9 | Trigger **Location becomes uncertain** | You hear that guidance is paused, and the last known point | | |
| 10 | Choose **Stop guidance** | You hear that guidance has stopped | | |
| 11 | Choose **Plan a new trip**, pick a room, then **Cancel** at **Route ready** | Cancel is easy to find and its result is announced | | |
| 12 | Type a command in **Type what you would say** and press Enter | The field has a name, and the reply is announced | | |
| 13 | Finish a trip to Room 40, then choose **Save this place** | The offer to save is announced, then the confirmation | | |
| 14 | Throughout | No instruction is announced twice, cut off, or skipped | | |
| 15 | Throughout | Focus never disappears or jumps somewhere unexpected | | |

## Record

| Item | Entry |
|------|-------|
| Tester | |
| Date | |
| Screen reader and version | |
| Browser and version | |
| Overall result (Pass / Fail) | |

Record every failure, even if it is later fixed. Retest after a fix and add a new row to the notes.
