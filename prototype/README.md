# THEIA Prototype

A desktop simulation of THEIA as a mobile app. Positioning, vibration, and every event are simulated. Do not use it to navigate.

## Documents

| Document | For |
|----------|-----|
| [User manual](docs/user-manual.md) | Using the phone |
| [Demo script](docs/demo-script.md) | Presenting the prototype |
| [Requirement coverage](docs/requirements-coverage.md) | What is built, simulated, or different |
| [Traceability](docs/traceability.md) | Problems, goals, requirements, scenarios, and tests |
| [Accessibility review](docs/accessibility-review.md) | What was checked, found, and not checked |
| [T07 screen reader check](docs/T07-screen-reader-check.md) | The manual test and its result |
| [Response times](docs/NFR-13-latency.md) | NFR-13 measurements |
| [WRS alignment](docs/wrs-alignment.md) | How the prototype follows WRS 2.0, and issues to fix in the WRS |

## Requirements

- [Git](https://git-scm.com/)
- Node.js 22.18 or newer (check with `node --version`)
- A current version of Chrome or Edge

## Run it

The first time, get the code and install what it needs. This step needs an internet connection.

```
git clone --branch prototype https://github.com/takoosh808/CS484.git
cd CS484/prototype
npm install
```

Then, each time, from the `prototype` folder:

```
npm run build
npm start
```

Open http://127.0.0.1:3001. Press Ctrl+C in the terminal to stop the server. The app then runs without internet, except optional voice input, which may need it.

THEIA's voice starts **off**, so a screen reader can announce messages. To hear THEIA, turn on **Spoken output** in Simulation controls, then select **Repeat**.

## Develop

| Command | What it does |
|---------|--------------|
| `npm run dev` | Runs the server and a reloading app at http://127.0.0.1:5173 |
| `npm test` | Runs the automated tests |
| `npm run typecheck` | Checks TypeScript types |
| `npm run trace` | Rewrites [docs/traceability.md](docs/traceability.md) after requirements or scenarios change |

Stop `npm start` before running `npm run dev`, because both use port 3001.

## If it does not start

| Problem | What to do |
|---------|------------|
| `EADDRINUSE` or "address already in use" | The app is probably already running. Use that window, or stop it with Ctrl+C. To use another port for `npm start`: in PowerShell, `$env:PORT=3002; npm start`; in Git Bash, `PORT=3002 npm start`. Then open that port |
| `npm run dev` fails on port 3001 | Stop whatever is using it. The development setup always uses 3001 |
| The page is blank or out of date | Run `npm run build` again, then reload |
| Errors during `npm install` | Check your Node.js version and internet connection |

## Using the simulator

- **Phone:** use the buttons, or type what you would say.
- **Simulation controls:** choose a scenario, make events happen, turn spoken output on or off, or reset the demo. Reset also restores the test user's settings and removes saved places and history.
- **Assumptions:** shows what the current step assumes, or the full list.

## What you can demonstrate

Pick a scenario, then choose events under **Make something happen** to move the story forward.

### 1. Classroom trip

The main entrance is on floor 0. Room 40 is on floor 0, Room 140 on floor 1, and Room 240 on floor 2.

| Case | How to show it |
|------|----------------|
| Slide path | Main entrance, Room 40, **Yes, correct**, start, then the corner, turn, and door events |
| Unclear destination | Choose **Room 4** |
| Missed turn | On the way to Room 40, at **Turn left now**, choose **Stevie misses the turn** |
| Lost location | On any walking or riding step, choose **Location becomes uncertain** |
| No usable route | When confirming the room, choose **No usable route can be found** |
| Multiple floors | Choose Room 140 or Room 240, then elevator or stairs |
| Floor choice | In the elevator or on the stair landing, choose floor 0, 1, or 2 |
| Different floor | Choose a floor other than the destination's, then pick that floor's room or continue to the original floor |

### 2. Blocked hallway

| Case | How to show it |
|------|----------------|
| Accept another route | Start, report the blockage with a known route, then **Use that route** and follow the events |
| Hear the warning again | At the warning, choose **Repeat** |
| Decline the route | Choose **No thanks** |
| No other route | Report the blockage with no other route |

### 3. Lost visitor

| Case | How to show it |
|------|----------------|
| Connected | **Get help**, **Jordan**, **Confirm request**, then the event **Jordan answers** |
| Cannot connect | Choose **Jordan cannot be reached**, then try the other contact or cancel |
| Share location | Choose **Confirm + share** |
| Wrong contact | Choose **Change contact** before confirming |
| Cancel | Cancel before confirming, or cancel while connecting, and compare the messages |

### 4. Guidance settings

| Case | How to show it |
|------|----------------|
| Slide path | **Settings**, **Change settings**, **Louder**, **Fewer repeats**, **Preview**, **Save changes** |
| Cancel | Cancel before saving; the previous settings remain |
| Not understood | Type an unknown word while adjusting |
| Caretaker helps | Use the caretaker event; the user still has to approve |
| Save fails | Preview, stop the server, then choose **Save changes** |

Help requests are simulated. Nothing is sent, and the contacts are fictional. At 150 percent text on a short window, you may need to scroll the message area on the phone.

## WRS demonstration tests

Choose a test under **Phase II WRS tests** in the scenario list. The controls panel shows the WRS scenario, the expected result, and how to run it.

| Test | Checks | How it is verified |
|------|--------|--------------------|
| T01 | Floor 1 to floor 2 by elevator | Automated tests |
| T02 | Obstacle warning, and camera unavailable | Automated tests |
| T03 | Directions pause when location is lost | Automated tests |
| T04 | Saved route while offline, and its limits | Automated tests |
| T05 | Cancelling a possible-fall alert sends nothing | Automated tests |
| T06 | No false delivery message while offline | Automated tests |
| T07 | Screen reader use | Manual, **retest required**: [checklist](docs/T07-screen-reader-check.md) |
| T08 | No records while routine tracking is off | Automated tests, including the server |

Sensors, falls, network loss, and the saved map are all simulated. T05 uses a real countdown.

## Other requirement features

| Feature | How to show it |
|---------|----------------|
| Routine suggestions (FR-8) | Choose **Routine suggestions** under **More requirement demos** |
| Timed suggestion (OP-08) | In that demo, start tracking, import the schedule, choose **Alert at 8:45**, then **The clock reaches 8:45** |
| Setup, guidance mode, and contacts | Choose **Getting started** under **More requirement demos** |
| Saved places | On arrival, choose **Save this place**; then plan a trip and choose **Saved places** |
| Position estimate | Start the classroom trip; **THEIA cannot estimate the position** shows the other case |
| Last known point (FR-9) | Choose **Location becomes uncertain** on any walking step |
| Floor-route preference (FR-6) | In settings, open **More settings**, choose **Floor route**, preview, and save. Then plan a trip to Room 140 or 240 |
| Motion sensing unavailable (FR-10) | In T02 or T05, use a motion sensor event at the start |
| Spoken reminder (NFR-5) | With standard repeats, wait 10 seconds on a walking step that has no turn |
| Help while walking (NFR-6) | Choose **Get help** on a walking step |
| Safety notice (NFR-12) | Open the notice on a starting screen, or type **safety notice** on any screen |
| Response times (NFR-13) | Open **Response times (test harness)** in Simulation controls; see [measured results](docs/NFR-13-latency.md) |

See [requirement coverage](docs/requirements-coverage.md) for every requirement, its status, and its limits.

## This computer's sensors and voice input

The **This computer's sensors** panel shows real information about the computer running the demo. It is separate from the simulation.

| Item | What you can do | What it does not do |
|------|-----------------|---------------------|
| Camera | See a live preview and its status | Detect obstacles |
| Microphone | See a moving sound level and its status | Record anything |
| Motion sensor | Check whether motion readings arrive | Detect falls. Many computers report no motion data. On the team lead's Dell XPS 9315, Windows reports no accelerometer, gyroscope, or orientation sensor, so **no motion data** is the expected result there |
| Network | See the browser's online or offline status | Prove that the internet is reachable |

Nothing is checked until you ask. Type **sensor status** on the phone to hear the results.

### Voice input

1. Select **Allow voice input**. A **Talk** button appears beside **Say**.
2. Select **Talk**, allow microphone access if asked, and say a choice, such as **Main entrance**.
3. The phone shows what it heard.

4. Optional: select **Hands-free listening**. THEIA listens between its messages and acts only on a whole command. Say **stop listening** or select **Pause mic** to pause. Use headphones. It has not been tried with a real microphone.

To send a help request or delete something by voice, say the command **twice**. A button press or typed command acts at once.

Voice input uses the browser's speech recognition. It may send your audio to an online service and need the internet. Typing and buttons work without it.

## Layout

| Folder | Contents |
|--------|----------|
| `src/engine` | Moves a scenario from step to step |
| `src/data` | Scenarios, assumptions, vibration patterns, and the test user |
| `src/components` | The phone and the two side panels |
| `server` | Local backend that saves the test user's preferences and routine history in `data/user.json` |
| `tests` | Engine, scenario, WRS test, backend, and document consistency tests |
| `scripts` | Writes the traceability table |
| `docs` | The documents listed above |
