import type { Choice, MapState, Point, Scenario, Step, StepContext, StepDefinition } from '../../engine/types.ts'
import type { Preferences } from '../user.ts'
import { places, roomName, type Floor } from '../building.ts'
import { floorSteps, type Transfer } from './floors.ts'
import { helpSteps } from './help.ts'
import { arrivedStep, getHelp, leg, stopGuidance, stoppedStep } from './shared.ts'

const planNewTrip: Choice = { label: 'Plan a new trip', to: 'askStart', say: ['new trip'] }

const onGround = (user: Point, route?: Point[]): MapState => ({ floor: 0, user, route })
const route40: Point[] = [places.entrance, places.corner, places.door40]
const routeTo = (kind: Transfer): Point[] => [
  places.entrance,
  places.nearElevator,
  places.hallJoin,
  kind === 'elevator' ? places.elevator : places.stairs,
]

const rooms: { floor: Floor; say: string[] }[] = [
  { floor: 0, say: ['40', 'forty'] },
  { floor: 1, say: ['140', 'one forty'] },
  { floor: 2, say: ['240', 'two forty'] },
]
const roomChoices: Choice[] = rooms.map(({ floor, say }) => ({
  label: roomName(floor),
  to: `confirm_${floor}`,
  say,
  primary: false,
}))

/** Confirm the destination before any route is calculated. */
function confirmDestination(floor: Floor): Step {
  const room = roomName(floor)
  return {
    status: 'confirm',
    title: `Go to ${room}?`,
    detail: 'Starting at the main entrance.',
    speech: `You are starting at the main entrance. Your destination is ${room}. Is that correct?`,
    map: onGround(places.entrance),
    choices: [
      {
        label: 'Yes, correct',
        to: floor === 0 ? 'ready40' : `transfer_${floor}`,
        say: ['yes', 'correct', 'confirm', 'yes that is correct'],
      },
      { label: 'Change room', to: 'askDestination', say: ['change classroom', 'change destination'] },
      { label: 'Change start', to: 'askStart', say: ['change starting point'] },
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
    detail: `${room}${via}.`,
    speech: `Your route to ${room}${via} is ready. Say start when you are ready to walk.`,
    map: onGround(places.entrance, route),
    choices: [
      { label: 'Start guidance', to: start, say: ['start', 'ready'] },
      { label: 'Cancel', to: 'stopped', say: ['stop'], exit: true },
    ],
    assumptions: ['SIM-5', 'ASM-1', 'ASM-7'],
    requirements: ['FR-3', 'FR-4'],
  }
}

export const preferenceNote = (route: Preferences['floorRoute']) =>
  route === 'ask' ? '' : ` Your saved preference is the ${route}.`

/** For a room on another floor: choose elevator or stairs, then confirm the route. */
function transferChoice(floor: Floor): Record<string, StepDefinition> {
  const room = roomName(floor)
  return {
    [`transfer_${floor}`]: ({ saved }: StepContext): Step => ({
      status: 'confirm',
      title: 'Elevator or stairs?',
      detail: `${room} is on floor ${floor}.`,
      speech: `${room} is on floor ${floor}. Would you like the elevator or the stairs?${preferenceNote(saved.floorRoute)}`,
      map: onGround(places.entrance),
      // Only a saved preference highlights a choice. The user still decides.
      choices: [
        {
          label: 'Elevator',
          to: `ready_elevator_${floor}`,
          say: ['take the elevator'],
          primary: saved.floorRoute === 'elevator',
        },
        { label: 'Stairs', to: `ready_stairs_${floor}`, say: ['take the stairs'], primary: saved.floorRoute === 'stairs' },
        { label: 'Cancel', to: 'stopped', say: ['stop'], exit: true },
      ],
      assumptions: ['DEC-6', 'ASM-6'],
      requirements: ['FR-3', 'FR-6'],
    }),
    [`ready_elevator_${floor}`]: routeReady(room, ' by elevator', `elevatorWalk_${floor}`, routeTo('elevator')),
    [`ready_stairs_${floor}`]: routeReady(room, ' by the stairs', `stairsWalk_${floor}`, routeTo('stairs')),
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
      map: onGround(places.entrance),
      choices: [
        { label: 'Main entrance', to: 'askDestination', say: ["I'm at the main entrance", 'entrance'] },
        { label: 'I am not sure', to: 'unknownStart', say: ["I don't know", "I'm not sure", 'not sure'] },
      ],
      assumptions: ['DEC-4', 'SIM-3', 'SIM-4'],
      requirements: ['FR-1', 'FR-2'],
    },
    unknownStart: {
      status: 'paused',
      simulated: 'location loss',
      title: 'Guidance cannot start',
      detail: 'THEIA needs a known starting point.',
      speech: 'I cannot start guidance without knowing where you are. You can try again or get help.',
      map: { floor: 0, user: places.entrance, uncertain: true },
      choices: [{ label: 'Try again', to: 'askStart' }, getHelp],
      assumptions: ['DEC-1', 'DEC-4'],
      requirements: ['FR-9'],
    },
    askDestination: {
      status: 'ready',
      title: 'Which classroom?',
      detail: 'Say a room number.',
      speech: 'Which classroom do you need?',
      map: onGround(places.entrance),
      choices: [...roomChoices, { label: 'Room 4', to: 'unclear', say: ['4', 'room four', 'four'] }],
      assumptions: ['ASM-1', 'ASM-9', 'ASM-17', 'SIM-3', 'DEC-23'],
      requirements: ['FR-1'],
    },
    unclear: {
      status: 'confirm',
      title: 'Which room?',
      detail: '3 rooms are similar.',
      speech: 'I am not sure which room you mean. Do you mean Room 40, Room 140, or Room 240?',
      map: onGround(places.entrance),
      choices: [...roomChoices, { label: 'Cancel', to: 'stopped', say: ['stop'], exit: true }],
      assumptions: ['ASM-9'],
      requirements: ['FR-1'],
    },
    confirm_0: confirmDestination(0),
    confirm_1: confirmDestination(1),
    confirm_2: confirmDestination(2),
    noRoute: {
      status: 'paused',
      title: 'Guidance cannot start',
      detail: 'No usable route was found.',
      speech: 'I cannot find a usable route, so I will not start guidance. You can get help or cancel.',
      map: onGround(places.entrance),
      choices: [getHelp, { label: 'Cancel', to: 'stopped', say: ['stop'], exit: true }],
      assumptions: ['SIM-5'],
      requirements: ['FR-3'],
    },
    ready40: routeReady('Room 40', '', 'walk', route40),

    ...leg({
      id: 'walk',
      title: 'Walk ahead 10 steps, then turn left',
      speech: 'Walk ahead 10 steps, then turn left.',
      map: onGround(places.entrance, route40),
      next: { label: 'Stevie reaches the corner', to: 'turnNow' },
      assumptions: ['ASM-3', 'DEC-3', 'SIM-1'],
      requirements: ['FR-4', 'NFR-3'],
    }),
    ...leg({
      id: 'turnNow',
      title: 'Turn left now',
      speech: 'Turn left now.',
      haptic: 'left',
      map: onGround(places.corner, route40),
      next: { label: 'Stevie completes the turn', to: 'finalLeg' },
      extraEvents: [{ label: 'Stevie misses the turn', to: 'missedTurn' }],
      assumptions: ['ASM-4', 'DEC-3', 'SIM-2'],
      requirements: ['FR-4', 'NFR-3'],
    }),
    missedTurn: {
      status: 'paused',
      simulated: 'location loss',
      title: 'Missed turn',
      detail: 'Directions are paused. Stay where you are.',
      speech:
        'You may have missed the turn. I have paused directions. Stay where you are. My estimate is that you are just past the corner. Can you confirm?',
      map: onGround(places.pastCorner),
      choices: [
        { label: 'Yes, past it', to: 'newRoute', say: ['yes', 'confirm', 'yes I am past the corner'] },
        { label: 'I am not sure', to: 'missedUnsure', say: ['no', "I'm not sure", 'not sure'] },
        stopGuidance,
      ],
      assumptions: ['ASM-10', 'DEC-5', 'SIM-1'],
      requirements: ['FR-2', 'FR-9'],
    },
    missedUnsure: {
      status: 'paused',
      simulated: 'location loss',
      title: 'Guidance paused',
      detail: 'Your location is not confirmed.',
      speech: 'I will not give directions until your location is confirmed. You can get help or stop.',
      map: { floor: 0, user: places.pastCorner, uncertain: true },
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
      map: onGround(places.pastCorner, [places.pastCorner, places.corner, places.door40]),
      choices: [{ label: 'Start new route', to: 'walkBack', say: ['start', 'ready'] }, stopGuidance],
      assumptions: ['DEC-2', 'DEC-5', 'SIM-5'],
      requirements: ['FR-3'],
    },
    ...leg({
      id: 'walkBack',
      title: 'Turn around and walk 3 steps',
      speech: 'Turn around and walk 3 steps back to the corner.',
      map: onGround(places.pastCorner, [places.pastCorner, places.corner, places.door40]),
      next: { label: 'Stevie is back at the corner', to: 'turnRight' },
      assumptions: ['ASM-5', 'DEC-5', 'SIM-1'],
      requirements: ['FR-4'],
    }),
    ...leg({
      id: 'turnRight',
      title: 'Turn right now',
      speech: 'Turn right now.',
      haptic: 'right',
      map: onGround(places.corner, [places.corner, places.door40]),
      next: { label: 'Stevie completes the turn', to: 'finalLeg' },
      assumptions: ['ASM-4', 'SIM-2'],
      requirements: ['FR-4', 'NFR-3'],
    }),
    ...leg({
      id: 'finalLeg',
      title: 'Walk ahead 6 steps',
      detail: 'Room 40 will be on your right.',
      speech: 'Walk ahead 6 steps. Room 40 will be on your right.',
      map: onGround(places.alongWestHall, [places.alongWestHall, places.door40]),
      next: { label: 'Stevie reaches the door of Room 40', to: 'arrived40' },
      assumptions: ['ASM-5', 'SIM-1'],
      requirements: ['FR-4'],
    }),
    arrived40: arrivedStep('Room 40', onGround(places.door40), 'right', planNewTrip),

    ...transferChoice(1),
    ...transferChoice(2),
    ...floorSteps('elevator', planNewTrip),
    ...floorSteps('stairs', planNewTrip),

    stopped: stoppedStep(planNewTrip),
    ...helpSteps(),
  },
}
