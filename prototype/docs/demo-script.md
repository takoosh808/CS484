# Demo Script

About **12 minutes**, plus questions. The Phase II time limit is not recorded in the repository, so **check it with the course** and use the cuts at the end if needed.

## Before the demo

| Check | Done |
|-------|------|
| Run `npm run build`, then `npm start`, and open http://127.0.0.1:3001 in Chrome or Edge | |
| Select **Reset demo** | |
| **Turn on Spoken output.** It starts off, and it turns off again if the page reloads | |
| Check that you can hear **Repeat** through the room's speakers | |
| Make the browser window as large as the screen allows | |
| If showing voice or the camera: try both **on the demo network**, and allow access in advance | |
| Close anything private that the camera or screen could show | |

## How to read the tables

- **Do** is exactly what to do. **Press** is a phone button. **Event** is a button under **Make something happen**. **Scenario** is a choice in the scenario list.
- **Screen** is the phone heading that should appear. A dash means it does not matter.
- If the screen differs, select **Reset demo**, choose the scenario again, and restart that part.

An automated test runs every Press and Event below and checks the headings. It does not check timing, sound, or the sensor part.

## 1. Opening (1 minute)

**Say:** THEIA is a proposed indoor navigation app for blind and visually impaired people. This is a simulation on a computer. Position, obstacles, falls, calls, and vibration are all simulated. It is not safe for real navigation.

**Show:** the three columns: the phone, the presenter controls, and the **Assumptions** panel, which explains every screen. Open **Safety and health data notice** on the phone.

## 2. Classroom trip (2.5 minutes)

**Say, from "Before THEIA":** Stevie knows to turn left around the corner but not when. Stevie turns too early and hits the wall.

| Do | Screen | Say |
|----|--------|-----|
| Scenario: 1. Classroom trip | Where are you now? | THEIA says its position estimate, which is simulated, and Stevie confirms it |
| Press: Main entrance | Which classroom? | Rooms are on floors 0, 1, and 2 |
| Press: Room 40 | Go to Room 40? | It reads the choice back |
| Press: Yes, correct | Route ready | No direction until Stevie is ready |
| Press: Start guidance | Walk ahead 10 steps, then turn left | |
| Event: Stevie reaches the corner | Turn left now | The turn cue and vibration arrive **at** the corner |
| Event: Location becomes uncertain | Guidance paused | THEIA names the last known point but will not guide back from an unknown position |
| Event: Location is confirmed again | Location found | It does not restart on its own |
| Press: Continue guidance | Turn left now | |
| Event: Stevie completes the turn | Walk ahead 6 steps | |
| Event: Stevie reaches the door of Room 40 | You have arrived | Stevie can save this place and pick it next time |

**Point out:** the floor plan shows where Stevie really is. THEIA only knows what the simulation tells it. Knowing the exact corner on a real phone is **unproven**.

## 3. Changing floors (1.5 minutes)

| Do | Screen | Say |
|----|--------|-----|
| Press: Plan a new trip | Where are you now? | |
| Press: Main entrance | Which classroom? | |
| Press: Room 240 | Go to Room 240? | |
| Press: Yes, correct | Elevator or stairs? | THEIA does not choose |
| Press: Stairs | Route ready | |
| Press: Start guidance | Walk ahead 8 steps | |
| Event: Stevie gets close to the stairs | Stairs just ahead | A repeating vibration |
| Event: Stevie reaches the stairs | Take the stairs up | |
| Event: Stevie reaches the landing | Which floor? | We assume the landing is a safe place to wait |
| Press: Floor 1 | Continue up to floor 1 | Stevie can change plans partway |
| Event: Stevie reaches floor 1 | You are on floor 1 | THEIA keeps the destination until Stevie changes it |
| Press: Stop guidance | Guidance stopped | |

## 4. Blocked hallway (1 minute)

| Do | Screen | Say |
|----|--------|-----|
| Scenario: 2. Blocked hallway | Route ready | A cart blocks a familiar route |
| Press: Start guidance | Walk ahead | |
| Event: THEIA learns of a blockage; another route is known | Hallway blocked. Stop. | We assume THEIA hears of it in time. It detects nothing itself |
| Press: Repeat | Hallway blocked. Stop. | The warning can be heard again before choosing |
| Press: Use that route | Turn around | The route changes only after the user agrees |
| Press: Stop guidance | Guidance stopped | |

## 5. Lost visitor (1.5 minutes)

| Do | Screen | Say |
|----|--------|-----|
| Scenario: 3. Lost visitor | Location uncertain | Guidance is already paused |
| Press: Get help | Who should help? | |
| Press: Jordan | Request help from Jordan? | Location is shared only if chosen |
| Press: Confirm request | Connecting | Connecting is not connected |
| Event: Jordan cannot be reached | Did not connect | It says plainly that no one answered |
| Press: Try Campus access desk | Request help from Campus access desk? | |
| Press: Confirm request | Connecting | |
| Event: Campus access desk answers | Connected | Connected does not mean they know where the visitor is |
| Press: End call | Help attempt ended | Guidance stays paused |

## 6. Guidance settings (1 minute)

| Do | Screen | Say |
|----|--------|-----|
| Scenario: 4. Guidance settings | THEIA | Directions are too quiet and repeated too often |
| Press: Settings | Your settings | |
| Press: Change settings | Adjust guidance | |
| Press: Louder | Adjust guidance | |
| Press: Fewer repeats | Adjust guidance | Turns and warnings are never removed |
| Press: Preview | Preview. Not saved. | The user hears it before approving |
| Press: Save changes | Settings saved | It says "saved" only after the server confirms |

## 7. WRS tests (2 minutes)

**Say:** The scenario list also has the WRS demonstration tests T01 to T08. We show two safety tests.

### T05: cancel a possible fall

| Do | Screen | Say |
|----|--------|-----|
| Scenario: T05. Possible fall, cancelled | Fall alert setting | The user chooses the wait in advance |
| Press: 15 seconds | Walk ahead 10 steps, then turn left | |
| Event: Simulate a possible fall | Are you OK? | A real countdown; a simulated fall |
| Press: I am OK | Alert cancelled | **Press within 15 seconds.** Nothing was sent |

### T08: routine tracking off

| Do | Screen | Say |
|----|--------|-----|
| Scenario: T08. Routine tracking off | Tracking is off | Off by default |
| Press: Start tracking | Tracking is on | |
| Press: Take a trip | Walk to Room 40 | |
| Event: Stevie reaches the door of Room 40 | Trip saved | One record |
| Press: Done | Tracking is on | |
| Press: Stop tracking | Tracking is off | |
| Press: Take a trip | Walk to Room 40 | |
| Event: Stevie reaches the door of Room 40 | Nothing saved | The count stays at 1. The **server** refuses to record |

## 8. This computer's sensors and voice (1 minute, optional)

Not covered by the automated check.

1. Select **Start camera preview**. **Say:** this is real, but it does not detect obstacles. Select **Stop camera**.
2. Select **Check motion sensor**. **Say:** on this laptop it reports no motion data, and THEIA says so honestly.
3. Select **Allow voice input**. Choose **1. Classroom trip**, select **Talk**, and say "Main entrance".
4. **Say:** sending a help request by voice needs the command twice, so one misheard word cannot contact anyone.

**If voice fails:** read the message on the phone, type the same words, and move on. Do not retry more than once.

**Hands-free** is not in this demo. Show it only after trying it with headphones on the demo computer. **Getting started**, saved places, and the 8:45 alert are extras for questions.

## 9. Close (30 seconds)

**Say:** What is simulated is listed on every screen and in our requirement coverage table. Not done: real positioning, obstacle and fall detection, real calls, testing with blind and visually impaired users, and VoiceOver or TalkBack testing. Open safety questions include where it is safe to stop.

Select **Reset demo**.

## If you need to cut time

Cut in this order: section 8 (1 minute), T08 (1 minute), section 3 (1.5 minutes). Keep sections 2, 4, 5, and 6, which are the four scenarios from the slides.

## If something goes wrong

| Problem | What to do |
|---------|------------|
| No sound | Check that **Spoken output** is on, then select **Repeat**. Otherwise read **THEIA says** aloud |
| A screen does not match | **Reset demo**, choose the scenario, restart that part |
| The page stops responding | Reload it. If needed, stop the server with Ctrl+C and run `npm start` |
| The fall countdown runs out | Say that this is the no-answer path, and that nothing real was sent. Choose T05 again |
