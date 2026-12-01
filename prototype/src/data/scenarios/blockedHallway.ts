import type { Choice, MapState, Point, Scenario } from '../../engine/types.ts'
import { detour, places } from '../building.ts'
import { helpSteps } from './help.ts'
import { arrivedSteps, getHelp, leg, stopGuidance, stoppedStep } from './shared.ts'

const restart: Choice = { label: 'Start over', to: 'ready', say: ['restart'] }

const familiar: Point[] = [places.inWestHall, places.door40]
const around: Point[] = [
  places.inWestHall,
  places.corner,
  places.pastCorner,
  detour.northWest,
  detour.rejoin,
  places.door40,
]

const map = (user: Point, extra: Partial<MapState> = {}): MapState => ({
  floor: 0,
  user,
  extraCorridors: detour.corridors,
  blocked: detour.cart,
  route: around,
  ...extra,
})
/** Before THEIA hears of the blockage, the cart is there but the route still runs through it. */
const before = map(places.inWestHall, { route: familiar })

const walking = { assumptions: ['SIM-1', 'ASM-4', 'ASM-5', 'ASM-13'], requirements: ['FR-4'] }
const turning = { assumptions: ['ASM-4', 'ASM-13', 'DEC-3', 'SIM-2'], requirements: ['FR-4', 'NFR-3'] }

export const blockedHallway: Scenario = {
  id: 'blocked-hallway',
  title: '2. Blocked hallway',
  asIs: {
    user: 'A visually impaired student on a familiar route',
    goal: 'Get past a blocked hallway and reach class',
    story: [
      'The student walks toward a classroom using a hallway they already know.',
      'A maintenance cart now blocks the hallway. Their remembered directions do not account for it.',
      'The student stops and asks someone whether there is another way around.',
      'The trip is interrupted, and the student needs new information before continuing.',
    ],
  },
  start: 'ready',
  steps: {
    ready: {
      status: 'confirm',
      title: 'Route ready',
      detail: 'Room 40. THEIA may not know about every obstacle.',
      speech:
        'Your route to Room 40 is ready. I may not know about every obstacle. Say start when you are ready to walk.',
      map: before,
      choices: [
        { label: 'Start guidance', to: 'walk', say: ['start', 'ready'] },
        { label: 'Cancel', to: 'stopped', say: ['stop'], exit: true },
      ],
      assumptions: ['ASM-1', 'ASM-12', 'SIM-5'],
      requirements: ['FR-4', 'FR-5'],
    },
    ...leg({
      id: 'walk',
      title: 'Walk ahead',
      detail: 'Room 40 will be on your right.',
      speech: 'Walk ahead 8 steps. Room 40 will be on your right.',
      map: before,
      next: { label: 'THEIA learns of a blockage; another route is known', to: 'blocked' },
      extraEvents: [{ label: 'THEIA learns of a blockage; no other route is known', to: 'noAlternative' }],
      assumptions: ['SIM-7', 'ASM-11', 'ASM-5'],
      requirements: ['FR-4', 'FR-5'],
    }),
    // The warning and the offer are one message, so "repeat" replays the warning before any choice.
    blocked: {
      status: 'paused',
      title: 'Hallway blocked. Stop.',
      detail: 'Another route is available.',
      speech:
        'The hallway ahead is blocked. Stop here. I know another route. It goes back to the corner and uses the north hallway. Do you want to use that route?',
      haptic: 'obstacle',
      simulated: 'obstacle',
      map: map(places.inWestHall),
      choices: [
        { label: 'Use that route', to: 'back', say: ['yes'] },
        { label: 'No thanks', to: 'declined', say: ['no'] },
        stopGuidance,
      ],
      assumptions: ['SIM-7', 'ASM-11', 'ASM-13', 'DEC-8', 'SIM-2'],
      requirements: ['FR-3', 'FR-5'],
    },
    declined: {
      status: 'paused',
      title: 'Guidance paused',
      detail: 'The new route was not accepted.',
      speech: 'I will not change your route. Guidance stays paused. Do you want help, or do you want to stop?',
      map: map(places.inWestHall, { route: undefined }),
      choices: [getHelp, stopGuidance],
      assumptions: ['DEC-8', 'DEC-12'],
      requirements: ['FR-5'],
    },
    noAlternative: {
      status: 'paused',
      title: 'Hallway blocked. Stop.',
      detail: 'No other route is known.',
      speech:
        'The hallway ahead is blocked. Stop here. I cannot give you a route around it. You can get help or stop guidance.',
      haptic: 'obstacle',
      simulated: 'obstacle',
      map: map(places.inWestHall, { route: undefined }),
      choices: [getHelp, stopGuidance],
      assumptions: ['SIM-7', 'ASM-11', 'SIM-2'],
      requirements: ['FR-3', 'FR-5'],
    },
    ...leg({
      id: 'back',
      title: 'Turn around',
      detail: 'Walk back to the corner.',
      speech: 'New route. Turn around and walk back to the corner. I will tell you when to turn.',
      map: map(places.inWestHall),
      next: { label: 'Student reaches the corner', to: 'turn1' },
      ...walking,
    }),
    ...leg({
      id: 'turn1',
      title: 'Turn left now',
      detail: 'Then walk to the end of the hallway.',
      speech: 'Turn left now. Then walk to the end of the hallway.',
      haptic: 'left',
      map: map(places.corner),
      next: { label: 'Student reaches the end of the hallway', to: 'turn2' },
      ...turning,
    }),
    ...leg({
      id: 'turn2',
      title: 'Turn left now',
      detail: 'Then walk to the next corner.',
      speech: 'Turn left now. Then walk to the next corner.',
      haptic: 'left',
      map: map(places.pastCorner),
      next: { label: 'Student reaches the next corner', to: 'turn3' },
      ...turning,
    }),
    ...leg({
      id: 'turn3',
      title: 'Turn left now',
      detail: 'Then walk to the main hallway.',
      speech: 'Turn left now. Then walk to the main hallway.',
      haptic: 'left',
      map: map(detour.northWest),
      next: { label: 'Student reaches the main hallway', to: 'turn4' },
      ...turning,
    }),
    ...leg({
      id: 'turn4',
      title: 'Turn right now',
      detail: 'Room 40 will be on your right.',
      speech: 'Turn right now. Then walk ahead. Room 40 will be on your right.',
      haptic: 'right',
      map: map(detour.rejoin),
      next: { label: 'Student reaches the door of Room 40', to: 'arrived' },
      ...turning,
    }),
    ...arrivedSteps('arrived', 'Room 40', map(places.door40), 'right', restart),
    stopped: stoppedStep(restart),
    ...helpSteps('', map(places.inWestHall, { route: undefined })),
  },
}
