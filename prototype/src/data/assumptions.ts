export type AssumptionKind = 'Simulated' | 'Assumption' | 'Team decision'

export interface Assumption {
  id: string
  kind: AssumptionKind
  statement: string
  why: string
  source: string
}

export const assumptions: Assumption[] = [
  {
    id: 'SIM-1',
    kind: 'Simulated',
    statement: 'THEIA knows only the position the simulation gives it. No phone sensors are read.',
    why: 'A desktop prototype cannot determine an indoor position.',
    source: 'Phase II project plan, risk R-3',
  },
  {
    id: 'SIM-2',
    kind: 'Simulated',
    statement: 'Vibration appears as an on-screen pulse with a text label.',
    why: 'A desktop computer cannot reproduce phone vibration.',
    source: 'Team decision; patterns from Phase I WRS section 4.2.1',
  },
  {
    id: 'SIM-3',
    kind: 'Simulated',
    statement:
      "The browser's speech output stands in for THEIA's voice. Typed commands and buttons stand in for speech input.",
    why: 'Browser speech recognition varies and may need an internet connection.',
    source: 'Team decision',
  },
  {
    id: 'SIM-4',
    kind: 'Simulated',
    statement: 'One built-in test user is signed in. Their preferences are saved in a local file.',
    why: 'The demonstration needs saved settings, not accounts.',
    source: 'Team decision',
  },
  {
    id: 'ASM-1',
    kind: 'Assumption',
    statement: 'The building and its routes are fictional.',
    why: 'No surveyed floor map is available.',
    source: 'Team decision; Vision section 4.2',
  },
  {
    id: 'ASM-2',
    kind: 'Assumption',
    statement: 'A digital map of the building exists. Having a map does not guarantee a known position.',
    why: 'Turn-by-turn guidance needs both a map and a credible position estimate.',
    source: 'Phase II WRS ID2; Vision section 4.3',
  },
  {
    id: 'ASM-3',
    kind: 'Assumption',
    statement: 'The instruction "walk ahead 10 steps, then turn left" is an example. The distance has not been measured.',
    why: 'It comes from the course example scenario.',
    source: 'Phase I scenario slides and speaker notes',
  },
  {
    id: 'SIM-5',
    kind: 'Simulated',
    statement: "Routes are written in advance. A presenter control decides when no usable route can be found.",
    why: "The prototype has no route-finding engine.",
    source: "Team decision",
  },
  {
    id: 'SIM-6',
    kind: 'Simulated',
    statement: "Help can be offered, but help requests are not built yet. No one is contacted.",
    why: "The help request scenario is scheduled for the next sprint.",
    source: "Team decision",
  },
  {
    id: 'ASM-4',
    kind: 'Assumption',
    statement: "THEIA can tell when the user reaches a corner, door, elevator, stairs or new floor, accurately enough to time each cue.",
    why: "A turn cue is only safe at the correct corner. This has not been shown to be possible on a real phone.",
    source: "Phase I slide notes: the turn cue needs to match the correct corner",
  },
  {
    id: 'ASM-5',
    kind: 'Assumption',
    statement: "Distances and turns other than the course example are invented for the fictional building.",
    why: "The slides describe only the first instruction.",
    source: "Team decision",
  },
  {
    id: 'ASM-6',
    kind: 'Assumption',
    statement: "The elevator and stairs both work and can be used. THEIA does not guide the user on the stairs themselves.",
    why: "Outages and stair safety are not modelled.",
    source: "Team decision; floor changes come from Phase II WRS FR-6",
  },
  {
    id: 'ASM-7',
    kind: 'Assumption',
    statement: "There are no obstacles on this route. THEIA does not promise that the path is clear.",
    why: "Blocked hallways are a separate scenario.",
    source: "Phase I scenario slides",
  },
  {
    id: 'ASM-8',
    kind: 'Assumption',
    statement: "It is safe for the user to stop where they are while guidance is paused.",
    why: "The documents do not cover pausing on stairs, in a doorway or in a busy hallway.",
    source: "Team decision; open safety question",
  },
  {
    id: 'ASM-9',
    kind: 'Assumption',
    statement: "The words \"room fourteen\" match both Room 114 and Room 214.",
    why: "It gives the unclear-destination case a concrete example.",
    source: "Phase I slide what-if: unclear destination",
  },
  {
    id: 'ASM-10',
    kind: 'Assumption',
    statement: "THEIA can detect a missed turn and still has a position estimate it trusts.",
    why: "Without a trusted estimate, THEIA treats the location as uncertain instead.",
    source: "Phase I slide what-if: missed turn",
  },
  {
    id: 'DEC-1',
    kind: 'Team decision',
    statement:
      'When location is uncertain, THEIA stops giving turns. It does not guide the user back to the last known point.',
    why: 'Directions based on an untrusted position could lead the user into danger. This replaces the fallback in Phase I issue DI-1 and the manual.',
    source: 'Phase II WRS FR-9; Vision section 6',
  },
  {
    id: 'DEC-2',
    kind: 'Team decision',
    statement: "After a pause, a new route or a floor change, THEIA waits for the user to say they are ready before giving directions.",
    why: "An instruction should not arrive while the user is not expecting it.",
    source: "Team decision",
  },
  {
    id: 'DEC-3',
    kind: 'Team decision',
    statement: "A turn vibration is given only at the moment to turn, not when the turn is first mentioned.",
    why: "An early vibration could cause the early turn in the as-is story.",
    source: "Team decision; Phase I scenario 1",
  },
  {
    id: 'DEC-4',
    kind: 'Team decision',
    statement: "The user states a starting point, and the simulation agrees with it. Without one, guidance does not start.",
    why: "The slides ask for a starting point, and the WRS expects THEIA to determine location. Both must be credible.",
    source: "Phase I scenario slides, to-be step 1; Phase II WRS FR-2",
  },
  {
    id: 'DEC-5',
    kind: 'Team decision',
    statement: "After a missed turn, THEIA asks the user to confirm the estimated position before offering a new route.",
    why: "Old directions no longer apply. Turning back is suggested only from a confirmed position.",
    source: "Phase I slide what-if; Vision section 6",
  },
  {
    id: 'DEC-6',
    kind: 'Team decision',
    statement: "THEIA does not choose between the elevator and stairs for the user. Floor changes extend the slide scenario.",
    why: "Some users cannot use stairs and others prefer them.",
    source: "Phase I issue FI-2; Phase II WRS FR-6 and test T01",
  },
  {
    id: 'DEC-7',
    kind: 'Team decision',
    statement: "The user can say \"stop\" while walking, and \"repeat\" at any step.",
    why: "The slides require both. No WRS requirement covers them yet.",
    source: "Phase I scenario slides; gap in the Phase II WRS",
  },
]

export const assumptionById = new Map(assumptions.map((a) => [a.id, a]))
