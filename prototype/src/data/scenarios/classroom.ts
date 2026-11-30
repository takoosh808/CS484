import type { Choice, HapticId, MapState, Point, Scenario, SimEvent, Step } from '../../engine/types.ts'
import { places } from '../building.ts'

const planNewTrip: Choice = { label: 'Plan a new trip', to: 'askStart', say: ['new trip'] }
const stopGuidance: Choice = { label: 'Stop guidance', to: 'stopped', say: ['stop'] }
const getHelp: Choice = { label: 'Get help', to: 'help', say: ['help'] }

interface Leg {
  id: string
  title: string
  detail?: string
  speech: string
  haptic?: HapticId
  map: MapState
  /** What happens when the user makes progress. */
  next: SimEvent
  extraEvents?: SimEvent[]
  assumptions: string[]
  requirements: string[]
}

/**
 * A walking instruction, plus what happens if location is lost during it.
 * After recovery THEIA waits for the user before it gives any direction again.
 */
function leg({ id, next, extraEvents = [], map, ...rest }: Leg): Record<string, Step> {
  const lost = `${id}Lost`
  const found = `${id}Found`
  const unknown: MapState = { floor: map.floor, user: map.user, uncertain: true }
  return {
    [id]: {
      ...rest,
      status: 'guiding',
      map,
      choices: [stopGuidance],
      events: [next, ...extraEvents, { label: 'Location becomes uncertain', to: lost }],
    },
    [lost]: {
      status: 'paused',
      title: 'Guidance paused',
      detail: 'Your location is uncertain. Stay where you are.',
      speech: 'I am not sure where you are. Guidance is paused. Stay where you are. You can get help or stop.',
      map: unknown,
      choices: [getHelp, stopGuidance],
      events: [{ label: 'Location is confirmed again', to: found }],
      assumptions: ['DEC-1', 'SIM-1', 'ASM-8'],
      requirements: ['FR-9', 'NFR-7'],
    },
    [found]: {
      status: 'confirm',
      title: 'Location found',
      detail: 'Continue when you are ready.',
      speech: 'I have your location again. Say continue when you are ready.',
      map,
      choices: [{ label: 'Continue guidance', to: id, say: ['continue'] }, stopGuidance],
      assumptions: ['DEC-2', 'SIM-1'],
      requirements: ['FR-9'],
    },
  }
}

const on1 = (user: Point, route?: Point[]): MapState => ({ floor: 1, user, route })
const on2 = (user: Point, route?: Point[]): MapState => ({ floor: 2, user, route })

const route114: Point[] = [places.entrance, places.corner, places.door114]
const routeElevator: Point[] = [places.entrance, places.nearElevator, [250, 120], places.elevator]
const routeStairs: Point[] = [places.entrance, places.nearStairs, [250, 120], places.stairs]
const upstairsFromElevator: Point[] = [places.elevator, places.upstairsHall, places.door214]
const upstairsFromStairs: Point[] = [places.stairs, places.upstairsHall, places.door214]

/** Confirm the destination before any route is calculated. */
function confirmDestination(room: '114' | '214', then: string): Step {
  return {
    status: 'confirm',
    title: `Go to Room ${room}?`,
    detail: 'Starting at the main entrance.',
    speech: `You are starting at the main entrance. Your destination is Room ${room}. Is that correct?`,
    map: on1(places.entrance),
    choices: [
      { label: 'Yes, that is correct', to: then, say: ['yes', 'correct', 'confirm'] },
      { label: 'Change classroom', to: 'askDestination', say: ['change destination'] },
      { label: 'Change starting point', to: 'askStart', say: ['change start'] },
    ],
    events: [{ label: 'No usable route can be found', to: 'noRoute' }],
    assumptions: ['SIM-5', 'ASM-1', 'ASM-2'],
    requirements: ['FR-1', 'FR-3'],
  }
}

function routeReady(room: string, via: string, start: string, route: Point[]): Step {
  return {
    status: 'confirm',
    title: 'Route ready',
    detail: `Room ${room}${via}.`,
    speech: `Your route to Room ${room}${via} is ready. Say start when you are ready to walk.`,
    map: on1(places.entrance, route),
    choices: [
      { label: 'Start guidance', to: start, say: ['start', 'ready'] },
      { label: 'Cancel', to: 'stopped', say: ['stop'] },
    ],
    assumptions: ['SIM-5', 'ASM-1', 'ASM-7'],
    requirements: ['FR-3', 'FR-4'],
  }
}

function arrived(room: string, map: MapState, side: string): Step {
  return {
    status: 'arrived',
    title: 'You have arrived',
    detail: `Room ${room} is on your ${side}.`,
    speech: `You have arrived. Room ${room} is on your ${side}.`,
    haptic: 'arrived',
    map,
    choices: [planNewTrip],
    assumptions: ['SIM-1', 'SIM-2'],
    requirements: ['FR-4', 'NFR-3'],
  }
}

/** Both ways up share this shape: walk, approach, change floors, confirm the new floor, walk. */
function floorChange(kind: 'elevator' | 'stairs'): Record<string, Step> {
  const elevator = kind === 'elevator'
  const side = elevator ? 'right' : 'left'
  const place = elevator ? places.elevator : places.stairs
  const route = elevator ? routeElevator : routeStairs
  const upstairs = elevator ? upstairsFromElevator : upstairsFromStairs
  const turn: 'left' | 'right' = elevator ? 'left' : 'right'
  const exit = elevator ? 'Leave the elevator' : 'Leave the top of the stairs'
  const the = elevator ? 'the elevator' : 'the stairs'
  const shared = { assumptions: ['SIM-1', 'ASM-4', 'ASM-6', 'DEC-3'], requirements: ['FR-4', 'FR-6'] }

  return {
    ...leg({
      id: `${kind}Walk`,
      title: 'Walk ahead 8 steps',
      speech: `Walk ahead 8 steps. ${elevator ? 'The elevator' : 'The stairs'} will be on your ${side}.`,
      map: on1(places.entrance, route),
      next: { label: `Stevie gets close to ${the}`, to: `${kind}Near` },
      ...shared,
    }),
    ...leg({
      id: `${kind}Near`,
      title: `${elevator ? 'Elevator' : 'Stairs'} just ahead`,
      speech: `${elevator ? 'The elevator is' : 'The stairs are'} just ahead on your ${side}.`,
      haptic: 'floor',
      map: on1(places.nearElevator, route),
      next: { label: `Stevie reaches ${the}`, to: `${kind}At` },
      ...shared,
      assumptions: [...shared.assumptions, 'SIM-2'],
    }),
    ...leg({
      id: `${kind}At`,
      title: elevator ? 'Take the elevator to floor 2' : 'Take the stairs to floor 2',
      speech: elevator ? 'You are at the elevator. Take it to floor 2.' : 'You are at the stairs. Go up to floor 2.',
      map: on1(place),
      next: { label: 'Stevie reaches floor 2', to: `${kind}Floor` },
      ...shared,
    }),
    [`${kind}Floor`]: {
      status: 'confirm',
      title: 'You are on floor 2',
      detail: 'Continue when you are ready.',
      speech: 'You are on floor 2. Say continue when you are ready.',
      map: on2(place, upstairs),
      choices: [{ label: 'Continue guidance', to: `${kind}Upstairs`, say: ['continue'] }, stopGuidance],
      assumptions: ['ASM-4', 'DEC-2', 'SIM-1'],
      requirements: ['FR-6'],
    },
    ...leg({
      id: `${kind}Upstairs`,
      title: 'Walk ahead to the hallway',
      detail: `Then you will turn ${turn}.`,
      speech: `${exit} and walk ahead to the hallway. I will tell you when to turn ${turn}.`,
      map: on2(place, upstairs),
      next: { label: 'Stevie reaches the hallway', to: `${kind}Turn` },
      ...shared,
      assumptions: ['ASM-1', 'ASM-4', 'ASM-5', 'DEC-3'],
    }),
    ...leg({
      id: `${kind}Turn`,
      title: `Turn ${turn} now`,
      speech: `Turn ${turn} now.`,
      haptic: turn,
      map: on2(places.upstairsHall, upstairs),
      next: { label: 'Stevie completes the turn', to: `${kind}Final` },
      ...shared,
      assumptions: ['ASM-4', 'DEC-3', 'SIM-2'],
    }),
    ...leg({
      id: `${kind}Final`,
      title: 'Walk ahead 5 steps',
      detail: 'Room 214 will be on your left.',
      speech: 'Walk ahead 5 steps. Room 214 will be on your left.',
      map: on2(places.upstairsHall, [places.upstairsHall, places.door214]),
      next: { label: 'Stevie reaches the door of Room 214', to: `${kind}Arrived` },
      ...shared,
      assumptions: ['ASM-1', 'ASM-5', 'SIM-1'],
    }),
    // Heading south, Room 214 is to the east: on the left, whichever way the user came up.
    [`${kind}Arrived`]: arrived('214', on2(places.door214), 'left'),
  }
}

export const classroom: Scenario = {
  id: 'classroom',
  title: '1. Classroom trip',
  asIs: {
    user: 'Stevie, a visually impaired student',
    goal: 'Reach the next classroom',
    story: [
      'Stevie knows to walk ahead a few steps and then turn left around the corner.',
      'However, Stevie is not sure when to turn.',
      'Stevie guesses, turns too early, hits the wall and gets a head injury.',
    ],
  },
  start: 'askStart',
  steps: {
    askStart: {
      status: 'ready',
      title: 'Where are you now?',
      speech: 'Hello. Where are you starting from?',
      map: on1(places.entrance),
      choices: [
        { label: 'Main entrance', to: 'askDestination', say: ["I'm at the main entrance", 'entrance'] },
        { label: 'I am not sure', to: 'unknownStart', say: ["I don't know", "I'm not sure", 'not sure'] },
      ],
      assumptions: ['DEC-4', 'SIM-3', 'SIM-4'],
      requirements: ['FR-1', 'FR-2'],
    },
    unknownStart: {
      status: 'paused',
      title: 'Guidance cannot start',
      detail: 'THEIA needs a known starting point.',
      speech: 'I cannot start guidance without knowing where you are. You can try again or get help.',
      map: { floor: 1, user: places.entrance, uncertain: true },
      choices: [{ label: 'Try again', to: 'askStart' }, getHelp],
      assumptions: ['DEC-1', 'DEC-4'],
      requirements: ['FR-9'],
    },
    askDestination: {
      status: 'ready',
      title: 'Which classroom?',
      detail: 'Say a room number.',
      speech: 'Which classroom do you need?',
      map: on1(places.entrance),
      choices: [
        { label: 'Room 114', to: 'confirm114', say: ['114', 'one fourteen'] },
        { label: 'Room 214', to: 'confirm214', say: ['214', 'two fourteen'] },
        { label: 'Room fourteen', to: 'unclear', say: ['14', 'room 14', 'fourteen'] },
      ],
      assumptions: ['ASM-1', 'ASM-9', 'SIM-3'],
      requirements: ['FR-1'],
    },
    unclear: {
      status: 'confirm',
      title: 'Which room fourteen?',
      detail: 'Two rooms match.',
      speech: 'I found two rooms that match. Do you mean Room 114 or Room 214?',
      map: on1(places.entrance),
      choices: [
        { label: 'Room 114', to: 'confirm114', say: ['114', 'one fourteen'] },
        { label: 'Room 214', to: 'confirm214', say: ['214', 'two fourteen'] },
        { label: 'Cancel', to: 'stopped', say: ['stop'] },
      ],
      assumptions: ['ASM-9'],
      requirements: ['FR-1'],
    },
    confirm114: confirmDestination('114', 'ready114'),
    confirm214: confirmDestination('214', 'chooseFloorTransfer'),
    noRoute: {
      status: 'paused',
      title: 'Guidance cannot start',
      detail: 'No usable route was found.',
      speech: 'I cannot find a usable route, so I will not start guidance. You can get help or cancel.',
      map: on1(places.entrance),
      choices: [getHelp, { label: 'Cancel', to: 'stopped', say: ['stop'] }],
      assumptions: ['SIM-5'],
      requirements: ['FR-3'],
    },
    ready114: routeReady('114', '', 'walk', route114),

    ...leg({
      id: 'walk',
      title: 'Walk ahead 10 steps, then turn left',
      speech: 'Walk ahead 10 steps, then turn left.',
      map: on1(places.entrance, route114),
      next: { label: 'Stevie reaches the corner', to: 'turnNow' },
      assumptions: ['ASM-3', 'DEC-3', 'SIM-1'],
      requirements: ['FR-4', 'NFR-3'],
    }),
    ...leg({
      id: 'turnNow',
      title: 'Turn left now',
      speech: 'Turn left now.',
      haptic: 'left',
      map: on1(places.corner, route114),
      next: { label: 'Stevie completes the turn', to: 'finalLeg' },
      extraEvents: [{ label: 'Stevie misses the turn', to: 'missedTurn' }],
      assumptions: ['ASM-4', 'DEC-3', 'SIM-2'],
      requirements: ['FR-4', 'NFR-3'],
    }),
    missedTurn: {
      status: 'paused',
      title: 'Missed turn',
      detail: 'Directions are paused. Stay where you are.',
      speech:
        'You may have missed the turn. I have paused directions. Stay where you are. My estimate is that you are just past the corner. Can you confirm?',
      map: on1(places.pastCorner),
      choices: [
        { label: 'Yes, I am past the corner', to: 'newRoute', say: ['yes', 'confirm'] },
        { label: 'I am not sure', to: 'missedUnsure', say: ['no', "I'm not sure", 'not sure'] },
        stopGuidance,
      ],
      assumptions: ['ASM-10', 'DEC-5', 'SIM-1'],
      requirements: ['FR-2', 'FR-9'],
    },
    missedUnsure: {
      status: 'paused',
      title: 'Guidance paused',
      detail: 'Your location is not confirmed.',
      speech: 'I will not give directions until your location is confirmed. You can get help or stop.',
      map: { floor: 1, user: places.pastCorner, uncertain: true },
      choices: [getHelp, stopGuidance],
      events: [{ label: 'Location is confirmed again', to: 'missedTurn' }],
      assumptions: ['DEC-1', 'DEC-5'],
      requirements: ['FR-9', 'NFR-7'],
    },
    newRoute: {
      status: 'confirm',
      title: 'New route ready',
      detail: 'Start when you are ready.',
      speech: 'I have a new route from just past the corner. Say start when you are ready.',
      map: on1(places.pastCorner, [places.pastCorner, places.corner, places.door114]),
      choices: [{ label: 'Start new route', to: 'walkBack', say: ['start', 'ready'] }, stopGuidance],
      assumptions: ['DEC-2', 'DEC-5', 'SIM-5'],
      requirements: ['FR-3'],
    },
    ...leg({
      id: 'walkBack',
      title: 'Turn around and walk 3 steps',
      speech: 'Turn around and walk 3 steps back to the corner.',
      map: on1(places.pastCorner, [places.pastCorner, places.corner, places.door114]),
      next: { label: 'Stevie is back at the corner', to: 'turnRight' },
      assumptions: ['ASM-5', 'DEC-5', 'SIM-1'],
      requirements: ['FR-4'],
    }),
    ...leg({
      id: 'turnRight',
      title: 'Turn right now',
      speech: 'Turn right now.',
      haptic: 'right',
      map: on1(places.corner, [places.corner, places.door114]),
      next: { label: 'Stevie completes the turn', to: 'finalLeg' },
      assumptions: ['ASM-4', 'SIM-2'],
      requirements: ['FR-4', 'NFR-3'],
    }),
    ...leg({
      id: 'finalLeg',
      title: 'Walk ahead 6 steps',
      detail: 'Room 114 will be on your right.',
      speech: 'Walk ahead 6 steps. Room 114 will be on your right.',
      map: on1(places.alongWestHall, [places.alongWestHall, places.door114]),
      next: { label: 'Stevie reaches the door of Room 114', to: 'arrived114' },
      assumptions: ['ASM-5', 'SIM-1'],
      requirements: ['FR-4'],
    }),
    arrived114: arrived('114', on1(places.door114), 'right'),

    chooseFloorTransfer: {
      status: 'confirm',
      title: 'Elevator or stairs?',
      detail: 'Room 214 is on floor 2.',
      speech: 'Room 214 is on floor 2. Would you like the elevator or the stairs?',
      map: on1(places.entrance),
      choices: [
        { label: 'Elevator', to: 'readyElevator', say: ['take the elevator'] },
        { label: 'Stairs', to: 'readyStairs', say: ['take the stairs'] },
        { label: 'Cancel', to: 'stopped', say: ['stop'] },
      ],
      assumptions: ['DEC-6', 'ASM-6'],
      requirements: ['FR-3', 'FR-6'],
    },
    readyElevator: routeReady('214', ' by elevator', 'elevatorWalk', routeElevator),
    readyStairs: routeReady('214', ' by the stairs', 'stairsWalk', routeStairs),
    ...floorChange('elevator'),
    ...floorChange('stairs'),

    stopped: {
      status: 'ready',
      title: 'Guidance stopped',
      speech: 'Guidance has stopped.',
      choices: [planNewTrip],
      assumptions: ['DEC-7'],
      requirements: ['FR-4'],
    },
    help: {
      status: 'paused',
      title: 'Help is not available yet',
      detail: 'No one has been contacted.',
      speech: 'Help requests are not available in this version. No one has been contacted.',
      choices: [planNewTrip],
      assumptions: ['SIM-6'],
      requirements: ['FR-7'],
    },
  },
}
