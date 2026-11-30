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
    id: 'DEC-1',
    kind: 'Team decision',
    statement:
      'When location is uncertain, THEIA stops giving turns. It does not guide the user back to the last known point.',
    why: 'Directions based on an untrusted position could lead the user into danger. This replaces the fallback in Phase I issue DI-1 and the manual.',
    source: 'Phase II WRS FR-9; Vision section 6',
  },
]

export const assumptionById = new Map(assumptions.map((a) => [a.id, a]))
