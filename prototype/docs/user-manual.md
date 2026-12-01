# THEIA User Manual

For the Phase II prototype.

## Before you start

THEIA is a student prototype of an indoor navigation app for blind and visually impaired people. This version runs in a web browser on a computer and looks like a phone.

**Do not use it to find your way or to get help in a real emergency.** The building, your position, obstacles, falls, network loss, calls, and vibration are all simulated.

> THEIA is a student prototype, not a certified medical device or guaranteed emergency-response system. Fall detection and emergency notifications may be inaccurate or unavailable. Do not rely on THEIA as the only source of navigation or emergency assistance.

Whether HIPAA applies to THEIA has not been legally reviewed, and this prototype does not claim HIPAA compliance. This wording is awaiting legal review.

To hear the full notice at any time, type **safety notice**. You can also open **Safety and health data notice** on a starting screen or when you ask for help.

## Sound and screen readers

**THEIA's own voice starts off.** This lets your screen reader announce each new message.

- **Without a screen reader:** turn on **Spoken output** in **Simulation controls** to hear THEIA.
- **With a screen reader:** leave **Spoken output** off, so two voices do not talk over each other.

It starts off again each time you reload the page.

## Set up THEIA

Setup is optional in this prototype. Choose **Getting started** in the scenario list.

1. Hear the safety notice, then choose **I understand**.
2. Hear which permissions are needed. Guidance needs none. Choose **Continue**.
3. Choose a building map. Only the **Demo building** is available.
4. Choose how THEIA guides you:

| Choice | What happens |
|--------|--------------|
| **Both** | Audio and vibration: messages are spoken, and turns also have a vibration |
| **Audio only** | No vibration |
| **Vibration turns** | A plain "turn left" or "turn right" is given by vibration only. Everything else is still spoken |

5. For Jordan and then the campus access desk, choose **Yes, allow** or **No**. Both are optional.
6. Choose **Save setup**, or **Change setup**. Nothing is saved before that.

The test user starts with both contacts allowed. **Spoken output** must be on for any choice to be heard in THEIA's voice. This prototype only draws vibration on screen.

## The phone screen

From top to bottom:

| Part | What it tells you |
|------|-------------------|
| Status strip | A word for the current state, plus a pattern |
| Simulation label | **Simulation mode**, or the kind of simulated event, such as an obstacle |
| Heading | The most important thing right now |
| **THEIA says** | The words THEIA speaks |
| Vibration line | The vibration you would feel, in words |
| Buttons | Your choices |
| Text box | Type what you would say, then press Enter or select **Say** |

### Status words

| Word | Meaning | Pattern |
|------|---------|---------|
| **Ready** | Nothing is in progress | Outline |
| **Guiding** | THEIA is giving directions | Bars |
| **Check and confirm** | THEIA is waiting for your answer | Dots |
| **Guidance paused** | THEIA has stopped giving directions | Dots |
| **Arrived** | You have reached the room | Solid |

### How the buttons are arranged

- Choices sit side by side.
- **Cancel** or **Stop guidance** is below the choices.
- **Repeat** is last. It says the current message again.
- A white button is the usual next step or your saved choice. When choices are equal, such as three rooms, none is white.

## Giving commands

You can use a button, type, or speak. Typing a button's name does the same as selecting it. Many shorter phrases also work, such as "stop", "yes", or "140".

If THEIA does not understand, nothing changes. It lists what you can say.

### Voice

Voice is off until you turn it on.

1. In **This computer's sensors**, select **Allow voice input**.
2. On the phone, select **Talk**.
3. Allow the browser to use the microphone, if it asks.
4. Say one command. The phone shows what it heard.

Select **Stop mic** to stop listening. THEIA stops speaking while it listens, and stops listening when a new message arrives.

### Hands-free listening

After **Allow voice input**, also select **Hands-free listening**. THEIA then listens between its messages, so you do not select **Talk** each time.

- It acts only when what you say is **exactly a command**. It ignores other talk, and shows what it heard.
- It does not listen while its own voice is speaking.
- Say **stop listening**, or select **Pause mic**. Select **Resume mic** to start again.
- If voice stops working, listening pauses and the phone says why.
- **Use headphones.** A nearby person, or a screen reader reading a single button name, could be heard as a command.

Hands-free listening has not yet been tried with a real microphone.

**Say it twice:** by voice, anything that sends a help request or deletes history needs the same command two times. Select **Talk** before each one. A button or typed command acts at once.

Your browser may send your audio to an online speech service, and voice may need the internet. Buttons and typing work without it.

## Go to a room

The main entrance is on floor 0. Room 40 is on floor 0, Room 140 on floor 1, and Room 240 on floor 2.

1. THEIA says where it thinks you are. In this prototype the estimate is simulated. Choose **Main entrance** if that is right. If not, choose **I am not sure**. THEIA will not start guidance. If it has no estimate, it says so and asks where you are.
2. Choose **Room 40**, **Room 140**, or **Room 240**.
3. THEIA reads back your start and room. Choose **Yes, correct**, **Change room**, or **Change start**.
4. For another floor, choose how to get there (see [Change floors](#change-floors)).
5. When the route is ready, choose **Start guidance**. THEIA gives no direction until you do.
6. Follow each instruction. THEIA says when to turn, **at** the turn.
7. THEIA tells you when you arrive and which side the door is on. Choose **Plan a new trip** to go somewhere else.

### Saved places

- When you arrive, choose **Save this place** to keep the room. THEIA says it is saved only after the save is confirmed.
- When choosing a classroom, choose **Saved places** to pick one. THEIA still asks you to confirm it.
- To remove them all, choose **Forget places**. By voice, say it twice.

A place is saved only when you ask, even with routine tracking off. The routine tracking test and routine suggestions demo do not offer saving.

While walking:

- **Repeat** says the instruction again.
- **Stop guidance** ends it.
- **Get help** starts a help request.
- With standard repeats, a walking instruction is said once more after 10 seconds. A turn is never repeated this way.

### If the room is unclear

If you say **Room 4**, THEIA asks whether you mean Room 40, 140, or 240.

### If there is no route

THEIA does not start guidance. Choose **Get help** or **Cancel**.

### If you miss a turn

Directions pause. THEIA says where it thinks you are and asks you to confirm.

- **Yes, past it:** THEIA offers a new route. Choose **Start new route** when ready.
- **I am not sure:** THEIA gives no new directions. Choose **Get help** or **Stop guidance**.

### If THEIA loses your location

Directions pause. THEIA does not guess. It names your **last known point**, which may be out of date, and **does not guide you back to it**. Stay where you are, if that is safe. Choose **Get help** or **Stop guidance**.

When your location is found again, directions do **not** restart on their own. Choose **Continue guidance** when ready.

> **Open safety question:** it may not be safe to stop on stairs, in a doorway, or in a busy hallway. The project has not solved this.

## Change floors

1. Choose **Elevator** or **Stairs**. If you saved a floor route, that button is white, and you still choose.
2. Follow the directions. A repeating vibration means you are close.
3. In the elevator, or on a stair landing partway, choose **Floor 0**, **Floor 1**, or **Floor 2**.
4. **In the elevator, press the floor button yourself.** THEIA cannot control the elevator.
5. When you reach your floor, choose **Continue guidance**.

The prototype assumes the stair landing is a safe place to wait. THEIA does not guide you on the stairs themselves.

### If you get off on a different floor

THEIA keeps your destination until you change it. It asks you to choose:

- the room on the floor you are on, or
- your destination's floor, to keep going.

## If a hallway is blocked

THEIA says to stop and uses one long vibration. **Repeat** says the warning again.

- If another route is known, choose **Use that route** or **No thanks**. The route changes only if you accept it.
- If you decline, or no route is known, guidance stays paused. Choose **Get help** or **Stop guidance**.

THEIA only knows about reported obstacles. **It never means the way is clear.** Keep using your cane, guide dog, or other aid.

## Ask for help

Choose **Get help**. Guidance pauses.

1. Choose **Jordan** or **Access desk**. These are made-up contacts. Only contacts you allowed are offered. With none allowed, THEIA says it cannot send a request. You can allow one in **Getting started**.
2. THEIA reads your choice back. Choose one:
   - **Confirm request:** sends without your location.
   - **Confirm + share:** includes your last known location, which may be wrong.
   - **Change contact:** pick again.
   - **Cancel:** contacts no one.
3. Listen to the status.

| THEIA says | What it means |
|------------|---------------|
| Connecting | **Not** connected yet. You can choose **Cancel request** |
| Connected | A contact answered. It does not mean they know where you are. Choose **End call** when done |
| Did not connect | No one answered. Choose **Try Campus access desk**, **Try Jordan**, or **Cancel**. With one contact allowed, choose **Try again** |

After a request starts, cancelling cannot undo contact that already happened. Asking for help does not restart guidance.

THEIA does **not** call emergency services.

### Help without a network

THEIA says the request could not be sent, and that no one has received it. It does not save the request to send later. When the network returns, ask again.

## Possible fall alert

This is shown in test T05. No real fall is detected.

First choose how long THEIA waits for an answer: **15 seconds**, **30 seconds**, **60 seconds**, or **Never send**.

After a possible fall:

- **I am OK** cancels. Nothing is sent.
- **Get help now** opens the help choices.
- If you do not answer in time, THEIA tries to reach Jordan, or the access desk if only it is allowed, **without your location**. With **Never send**, it contacts no one unless you ask. With no contact allowed, only **Never send** is offered.

If motion sensing is unavailable, THEIA says it cannot notice a possible fall.

## If the network is off

This is shown in test T04. With a saved map, THEIA can keep guiding while it still has a position it trusts. **A saved map alone cannot tell where you are.** If your position is lost, guidance pauses. Help cannot be sent while offline. Without a saved map, guidance does not start.

## Change settings

1. Choose **Settings**. THEIA reads your volume and repeats.
2. Choose **Change settings**.
3. Adjust: **Louder**, **Quieter**, **Fewer repeats** or **More repeats**.
4. For more, choose **More settings**: **Faster**, **Slower**, **Larger text**, **Smaller text**, **Vibration**, or **Floor route**. **Back** returns.
5. Choose **Preview** to hear and see your changes. The sample is not a real direction.
6. Choose **Save changes**, **Change settings**, or **Cancel**.

Nothing is saved before **Save changes**. THEIA says "saved" only after the save is confirmed. If it cannot confirm, your old settings stay in use. Choose **Try again** or **Cancel**.

A caretaker can help, but check the preview and approve it yourself. Fewer repeats never removes turns or warnings.

At the largest text size, you may need to scroll the message.

## Routine suggestions

Tracking and suggestions are **off** until you turn them on.

| Choose | What happens |
|--------|--------------|
| **Start tracking** or **Stop tracking** | Turns tracking on or off. Stopping keeps earlier records |
| **Import schedule** | Adds a sample class schedule, if tracking is on |
| **Log a trip** | Saves a trip, if tracking is on |
| **Get suggestion** | Suggests a room from your schedule, or one you visited at least twice. Answer **Yes** or **No thanks** |
| **Delete history** | Removes trips and the schedule after you choose **Delete** |
| **Alert at 8:45** | Offers a suggestion at 8:45, while tracking is on. The same button then stops the alert |

A suggestion never starts guidance. For the demo, the presenter uses **The clock reaches 8:45**.

## Vibration patterns

| Pattern | Meaning |
|---------|---------|
| 1 short pulse | Turn left |
| 2 short pulses | Turn right |
| 1 long pulse | Obstacle ahead, stop |
| 3 quick pulses | Arrived |
| A pulse every few seconds | Close to the elevator or stairs |

In this prototype, vibration is only drawn on screen.

## Keyboard and screen readers

- Use **Skip to the phone** to reach the phone quickly.
- Move with Tab and Shift+Tab. Select with Enter or Space.
- With a screen reader, leave **Spoken output** off so the two voices do not overlap.

This desktop prototype has not been tested with VoiceOver or TalkBack, or by blind or visually impaired users.

## Troubleshooting

| Problem | Try this |
|---------|----------|
| No sound | Turn on **Spoken output**, which starts off. Then select **Repeat** and check the volume |
| THEIA did not understand | Use the words on a button |
| **Talk** is missing | Select **Allow voice input**. If you cannot, this browser has no voice input |
| Voice does not work | Read the message under the text box, then type instead |
| "No motion data" | Many laptops have no motion sensor |
| "Server not reachable" | Start the app again. Settings and history cannot be saved without it |
| You want to start over | Select **Reset demo**. This also erases saved settings, places, and history, and allows both contacts again |

## For the person running the demo

The panels beside the phone are not part of THEIA.

| Panel | Use |
|-------|-----|
| **Simulation controls** | Choose a scenario; use **Make something happen** to move the story; see the floor plan and activity |
| **Assumptions** | Shows what each screen simulates, assumes, or decides |
| **This computer's sensors** | **Start camera preview**, **Check microphone**, **Check motion sensor**, and voice, including hands-free. It does not affect the simulation |
| **Response times (test harness)** | Timing measurements, with **Download results** |

Type **sensor status** to hear what the sensor panel found.
