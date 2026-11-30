# THEIA Prototype

A desktop simulation of THEIA as a mobile app. Positioning, vibration, and every event are simulated. Do not use it to navigate.

## Requirements

- Node.js 22.18 or newer
- A current version of Chrome or Edge

## Run it

From this folder:

```
npm install
npm run build
npm start
```

Then open http://127.0.0.1:3001. Only `npm install` needs an internet connection.

Browsers may stay silent until you click or type on the page. If you miss the first message, select **Repeat**.

## Develop

| Command | What it does |
|---------|--------------|
| `npm run dev` | Runs the server and a reloading app at http://127.0.0.1:5173 |
| `npm test` | Runs the automated tests |
| `npm run typecheck` | Checks TypeScript types |

Stop `npm start` before running `npm run dev`, because both use port 3001.

## Using the simulator

- **Phone:** use the buttons, or type what you would say.
- **Simulation controls:** choose a scenario, make events happen, turn spoken output off, or reset the demo. Reset also restores the test user's settings.
- **Assumptions:** shows what the current step assumes, or the full list.

## What you can demonstrate

Choose events under **Make something happen** to move the story forward.

| Case | How to show it |
|------|----------------|
| Slide path | Main entrance, Room 114, confirm, start, then the corner, turn, and door events |
| Unclear destination | Choose **Room fourteen** |
| Missed turn | At **Turn left now**, choose **Stevie misses the turn** |
| Lost location | On any walking step, choose **Location becomes uncertain** |
| No usable route | When confirming the classroom, choose **No usable route can be found** |
| Floor change | Choose **Room 214**, then elevator or stairs |

Help requests are not built yet. The app says that no one has been contacted.

## Layout

| Folder | Contents |
|--------|----------|
| `src/engine` | Moves a scenario from step to step |
| `src/data` | Scenarios, assumptions, vibration patterns, and the test user |
| `src/components` | The phone and the two side panels |
| `server` | Local backend that saves the test user's preferences in `data/user.json` |
| `tests` | Engine and backend tests |
