/*
  The acceptance scenarios in Phase II WRS section 4.2. Each "scenario" and "expected"
  string is quoted from that table.
*/
import { onlyReachable } from '../../engine/validate.ts'
import type { Choice, MapState, Point, Scenario, Step, StepContext, StepDefinition } from '../../engine/types.ts'
import { places } from '../building.ts'
import { classroom, preferenceNote } from './classroom.ts'
import { floorSteps } from './floors.ts'
import { allowedContacts, contactQuestion, contacts, helpSteps, NO_CONTACTS } from './help.ts'
import { arrivedSteps, getHelp, leg, stopGuidance, stoppedStep } from './shared.ts'

const startOver = (to: string): Choice => ({ label: 'Start over', to, say: ['restart'] })
const cancel = (to = 'stopped'): Choice => ({ label: 'Cancel', to, say: ['stop'], exit: true })

const ground = (user: Point, extra: Partial<MapState> = {}): MapState => ({ floor: 0, user, ...extra })
const route40: Point[] = [places.entrance, places.corner, places.door40]
const onRoute = (user: Point) => ground(user, { route: route40 })

const walking = { assumptions: ['SIM-1', 'ASM-1', 'ASM-5'], requirements: ['FR-4'] }

const ready = (detail: string, speech: string, to: string, extra: Partial<Step>): Step => ({
  status: 'confirm',
  title: 'Route ready',
  detail,
  speech,
  map: onRoute(places.entrance),
  choices: [{ label: 'Start guidance', to, say: ['start'] }, cancel()],
  assumptions: ['SIM-5', 'ASM-1'],
  requirements: ['FR-3'],
  ...extra,
})

/* T01: change floors by elevator, starting on floor 1. */

const outside140: MapState = { floor: 1, user: places.upperDoor }
const up: Point[] = [places.upperDoor, places.hallJoin, places.elevator]

const t01 = onlyReachable({
  id: 'wrs-t01',
  title: 'T01. Floor 1 to floor 2',
  wrsTest: {
    scenario: 'Choose route from floor 1 to floor 2 with elevator preferred',
    expected: 'Elevator transition route displayed/announced',
    requirements: 'FR-6, FR-3',
    howToRun: 'Choose Elevator, start, and follow the events to Room 240.',
  },
  start: 'start',
  steps: {
    start: {
      status: 'confirm',
      title: 'Go to Room 240?',
      detail: 'You are outside Room 140 on floor 1.',
      speech: 'You are outside Room 140 on floor 1. Your destination is Room 240. Is that correct?',
      map: outside140,
      choices: [{ label: 'Yes, correct', to: 'transfer', say: ['yes'] }, cancel()],
      assumptions: ['ASM-1', 'ASM-17', 'DEC-4'],
      requirements: ['FR-1', 'FR-2'],
    },
    transfer: ({ saved }: StepContext): Step => ({
      status: 'confirm',
      title: 'Elevator or stairs?',
      detail: 'Room 240 is on floor 2.',
      speech: `Room 240 is on floor 2. Would you like the elevator or the stairs?${preferenceNote(saved.floorRoute)}`,
      map: outside140,
      choices: [
        { label: 'Elevator', to: 'readyElevator', primary: saved.floorRoute === 'elevator' },
        { label: 'Stairs', to: 'readyStairs', primary: saved.floorRoute === 'stairs' },
        cancel(),
      ],
      assumptions: ['DEC-6', 'ASM-6'],
      requirements: ['FR-3', 'FR-6'],
    }),
    readyElevator: ready(
      'Room 240 by elevator.',
      'Your route to Room 240 uses the elevator from floor 1 to floor 2. Say start when you are ready.',
      'walkElevator',
      { map: { ...outside140, route: up }, requirements: ['FR-3', 'FR-6'] },
    ),
    // The test prefers the elevator. Stairs remain a real choice, so they work too.
    readyStairs: ready(
      'Room 240 by the stairs.',
      'Your route to Room 240 uses the stairs from floor 1 to floor 2. Say start when you are ready.',
      'walkStairs',
      { map: { ...outside140, route: [places.upperDoor, places.hallJoin, places.stairs] }, requirements: ['FR-6'] },
    ),
    ...leg({
      id: 'walkElevator',
      title: 'Walk ahead 5 steps',
      speech: 'Walk ahead 5 steps. The elevator will be on your right.',
      map: { ...outside140, route: up },
      next: { label: 'Stevie reaches the elevator', to: 'elevatorAt_1_2' },
      ...walking,
    }),
    ...leg({
      id: 'walkStairs',
      title: 'Walk ahead 5 steps',
      speech: 'Walk ahead 5 steps. The stairs will be on your left.',
      map: { ...outside140, route: [places.upperDoor, places.hallJoin, places.stairs] },
      next: { label: 'Stevie reaches the stairs', to: 'stairsAt_1_2' },
      ...walking,
    }),
    ...floorSteps('elevator', startOver('start')),
    ...floorSteps('stairs', startOver('start')),
    stopped: stoppedStep(startOver('start')),
    ...helpSteps(),
  },
})

/* T02: a detected obstruction, with camera availability reported honestly. */

const sensing = { assumptions: ['SIM-12', 'ASM-12', 'DEC-24', 'ASM-20'], requirements: ['FR-10', 'NFR-8'] }

const sensorRules = { assumptions: ['SIM-12', 'ASM-19', 'ASM-12'], requirements: ['FR-10', 'NFR-8'] }

const cameraOff = (id: string, reason: string): Record<string, Step> => ({
  [id]: {
    status: 'paused',
    title: 'Camera warnings unavailable',
    detail: reason,
    speech: `Camera warnings are unavailable. ${reason} I cannot warn you about obstacles with the camera. I can still give directions.`,
    map: onRoute(places.entrance),
    choices: [{ label: 'Continue without camera', to: 'blindWalk', say: ['continue'] }, cancel()],
    events: [{ label: 'Camera becomes available', to: 'ready' }],
    ...sensorRules,
  },
})

/** Without motion sensing only fall detection is lost. Everything else keeps working. */
const motionOff = (id: string, reason: string): Record<string, Step> => ({
  [id]: {
    status: 'paused',
    title: 'Motion sensing unavailable',
    detail: reason,
    speech: `Motion sensing is unavailable. ${reason} I cannot notice a possible fall. Camera warnings and directions still work.`,
    map: onRoute(places.entrance),
    choices: [{ label: 'Continue', to: 'walk' }, cancel()],
    events: [{ label: 'Motion sensor becomes available', to: 'ready' }],
    ...sensorRules,
  },
})

const t02: Scenario = {
  id: 'wrs-t02',
  title: 'T02. Detected obstruction',
  wrsTest: {
    scenario: 'Inject detected obstruction',
    expected: 'Audio/haptic warning; no claim that all obstacles are detected',
    requirements: 'FR-5, FR-10, NFR-8',
    howToRun: 'Start guidance, then choose Inject a detected obstruction. Also try the camera events first.',
  },
  start: 'ready',
  steps: {
    ready: ready(
      'Camera and motion available (simulated).',
      'Your route is ready. The camera and motion sensor are available in this simulation. I may not detect every obstacle. Say start when you are ready.',
      'walk',
      {
        events: [
          { label: 'Camera permission is denied', to: 'denied' },
          { label: 'Camera is temporarily unavailable', to: 'unavailable' },
          { label: 'Motion sensor permission is denied', to: 'motionDenied' },
          { label: 'Motion sensor is temporarily unavailable', to: 'motionUnavailable' },
        ],
        ...sensing,
      },
    ),
    ...cameraOff('denied', 'Camera permission is denied.'),
    ...cameraOff('unavailable', 'The camera is temporarily unavailable.'),
    ...motionOff('motionDenied', 'Motion permission is denied.'),
    ...motionOff('motionUnavailable', 'The sensor is temporarily unavailable.'),
    ...leg({
      id: 'walk',
      title: 'Walk ahead',
      detail: 'Camera warnings on. Not every obstacle may be detected.',
      speech: 'Walk ahead 10 steps, then turn left.',
      map: onRoute(places.entrance),
      next: { label: 'Stevie reaches the door of Room 40', to: 'arrived' },
      extraEvents: [
        { label: 'Inject a detected obstruction', to: 'detected' },
        { label: 'Camera stops working', to: 'unavailable' },
        { label: 'Motion sensor stops working', to: 'motionUnavailable' },
      ],
      assumptions: ['SIM-12', 'SIM-1', 'ASM-12'],
      requirements: ['FR-5', 'FR-10'],
    }),
    detected: {
      status: 'paused',
      title: 'Obstacle detected. Stop.',
      simulated: 'obstacle',
      detail: 'Simulated detection. There may be others.',
      speech: 'Obstacle detected ahead. Stop here. I may not detect every obstacle. You can get help or stop.',
      haptic: 'obstacle',
      map: ground(places.corner, { blocked: [214, 70] }),
      choices: [getHelp, stopGuidance],
      assumptions: ['SIM-12', 'ASM-12', 'SIM-2'],
      requirements: ['FR-5'],
    },
    ...leg({
      id: 'blindWalk',
      title: 'Walk ahead',
      detail: 'No camera warnings.',
      speech: 'Walk ahead 10 steps, then turn left. Camera warnings are off.',
      map: onRoute(places.entrance),
      next: { label: 'Stevie reaches the door of Room 40', to: 'arrived' },
      assumptions: ['ASM-19', 'SIM-12', 'SIM-1'],
      requirements: ['NFR-8'],
    }),
    ...arrivedSteps('arrived', 'Room 40', ground(places.door40), 'right', startOver('ready')),
    stopped: stoppedStep(startOver('ready')),
    ...helpSteps(),
  },
}

/* T03: location becomes unavailable while walking. */

const t03: Scenario = {
  id: 'wrs-t03',
  title: 'T03. Location unavailable',
  wrsTest: {
    scenario: 'Make localization unavailable',
    expected: 'Unsafe directions pause; explicit status heard/shown',
    requirements: 'FR-9, NFR-7',
    howToRun: 'Start guidance, then choose Location becomes uncertain on any walking step.',
  },
  start: 'ready',
  steps: {
    ready: ready('Room 40.', 'Your route to Room 40 is ready. Say start when you are ready to walk.', 'walk', {}),
    ...leg({
      id: 'walk',
      title: 'Walk ahead 10 steps, then turn left',
      speech: 'Walk ahead 10 steps, then turn left.',
      map: onRoute(places.entrance),
      next: { label: 'Stevie reaches the corner', to: 'turn' },
      ...walking,
    }),
    ...leg({
      id: 'turn',
      title: 'Turn left now',
      speech: 'Turn left now.',
      haptic: 'left',
      map: onRoute(places.corner),
      next: { label: 'Stevie reaches the door of Room 40', to: 'arrived' },
      assumptions: ['ASM-4', 'SIM-2'],
      requirements: ['FR-4'],
    }),
    ...arrivedSteps('arrived', 'Room 40', ground(places.door40), 'right', startOver('ready')),
    stopped: stoppedStep(startOver('ready')),
    ...helpSteps(),
  },
}

/* T04: the network drops while a map is saved on the phone. */

const offlineRules = { assumptions: ['SIM-11', 'ASM-18'], requirements: ['FR-11', 'NFR-4'] }
const offlineLabel = { simulated: 'network loss' as const }

const offlineLeg = leg({
  id: 'offlineWalk',
  title: 'Walk ahead',
  detail: 'Offline. Using the saved route.',
  speech: 'Using the saved route. Walk ahead 10 steps, then turn left.',
  map: onRoute(places.entrance),
  next: { label: 'Stevie reaches the door of Room 40', to: 'arrived' },
  ...offlineRules,
})
offlineLeg.offlineWalk = { ...offlineLeg.offlineWalk, choices: [stopGuidance], simulated: 'network loss' }
offlineLeg.offlineWalkLost = {
  ...offlineLeg.offlineWalkLost,
  detail: 'Offline. Last known: the main entrance.',
  speech:
    'I am not sure where you are. The saved map cannot tell me your position. My last known point was the main entrance. It may be out of date. Guidance is paused. Help messages cannot be sent while offline.',
  // Help needs the network, so it is not offered here.
  choices: [stopGuidance],
  assumptions: ['DEC-1', 'DEC-25', 'SIM-11', 'ASM-8'],
  requirements: ['FR-9', 'FR-11'],
}

const t04: Scenario = {
  id: 'wrs-t04',
  title: 'T04. Network off, saved map',
  wrsTest: {
    scenario: 'Turn off internet with cached map',
    expected: 'Cached route visible; limits of positioning shown',
    requirements: 'FR-11, NFR-4',
    howToRun: 'Start guidance, turn off the internet, then continue. Try making location uncertain while offline.',
  },
  start: 'ready',
  steps: {
    ready: ready(
      'Room 40. Map saved on phone (simulated).',
      'Your route to Room 40 is ready, and its map is saved on this phone. Say start when you are ready.',
      'walk',
      { events: [{ label: 'Network is off and no map is saved', to: 'noMap' }], ...offlineRules },
    ),
    noMap: {
      status: 'paused',
      title: 'Guidance cannot start',
      detail: 'Offline with no saved map.',
      ...offlineLabel,
      speech: 'You are offline and no map is saved on this phone. I cannot start guidance.',
      choices: [cancel()],
      assumptions: ['SIM-11'],
      requirements: ['FR-11'],
    },
    ...leg({
      id: 'walk',
      title: 'Walk ahead 10 steps, then turn left',
      speech: 'Walk ahead 10 steps, then turn left.',
      map: onRoute(places.entrance),
      next: { label: 'Stevie reaches the door of Room 40', to: 'arrived' },
      extraEvents: [{ label: 'Turn off the internet', to: 'offline' }],
      ...walking,
    }),
    offline: {
      status: 'confirm',
      title: 'You are offline',
      detail: 'Saved route shown. A map alone cannot find you.',
      ...offlineLabel,
      speech:
        'The network is off. I am using the saved map and route. Your position is still available in this simulation, but a saved map alone cannot tell me where you are. Help messages cannot be sent while offline. Say continue.',
      map: onRoute(places.entrance),
      choices: [{ label: 'Continue guidance', to: 'offlineWalk', say: ['continue'] }, stopGuidance],
      ...offlineRules,
    },
    ...offlineLeg,
    ...arrivedSteps('arrived', 'Room 40', ground(places.door40), 'right', startOver('ready')),
    stopped: stoppedStep(startOver('ready')),
    ...helpSteps(),
  },
}

/* T05: a possible fall, with a waiting time the user chose beforehand. */

export const FALL_WAITS = [15, 30, 60]

const falls = (wait: number | null): Record<string, StepDefinition> => {
  const key = wait ?? 'never'
  const fallRules = { assumptions: ['SIM-13', 'DEC-17', 'DEC-18'], requirements: ['FR-13', 'NFR-10'] }
  return {
    ...leg({
      id: `walk_${key}`,
      title: 'Walk ahead 10 steps, then turn left',
      speech: 'Walk ahead 10 steps, then turn left.',
      map: onRoute(places.entrance),
      next: { label: 'Stevie reaches the door of Room 40', to: 'arrived' },
      extraEvents: [{ label: 'Simulate a possible fall', to: `fall_${key}` }],
      ...walking,
    }),
    [`fall_${key}`]: ({ saved }: StepContext): Step => {
      // Without an allowed contact, no timer can send anything.
      const contact = allowedContacts(saved)[0]
      const timed = wait !== null && contact !== undefined
      return {
        status: 'confirm',
        title: 'Are you OK?',
        detail: 'Possible fall (simulated).',
        simulated: 'fall',
        speech: timed
          ? `I think you may have fallen. Are you OK? If you do not answer within ${wait} seconds, I will ask ${contact.short} for help, without your location. Say I am OK to cancel.`
          : 'I think you may have fallen. Are you OK? I will not contact anyone unless you ask.',
        haptic: 'obstacle',
        map: ground(places.entrance),
        choices: [
          { label: 'Get help now', to: 'help', say: ['help'], primary: false },
          { label: 'I am OK', to: `safe_${key}`, say: ["I'm OK", 'ok', 'cancel'], exit: true, primary: true },
        ],
        ...(timed
          ? {
              timeout: { seconds: wait, to: 'autoRequest' },
              events: [{ label: 'Skip the countdown: no answer', to: 'autoRequest' }],
            }
          : {}),
        ...fallRules,
      }
    },
    [`safe_${key}`]: {
      status: 'confirm',
      title: 'Alert cancelled',
      simulated: 'fall',
      detail: 'No request was sent.',
      speech: 'Alert cancelled. No request was sent. Say continue when you are ready.',
      map: ground(places.entrance),
      choices: [{ label: 'Continue guidance', to: `walk_${key}`, say: ['continue'] }, stopGuidance],
      ...fallRules,
    },
  }
}

const noMotion = (id: string, reason: string): Record<string, Step> => ({
  [id]: {
    status: 'paused',
    title: 'Fall alerts unavailable',
    detail: reason,
    speech: `Motion sensing is unavailable. ${reason} I cannot notice a possible fall. You can still ask for help.`,
    choices: [{ ...getHelp, primary: false }, cancel()],
    events: [{ label: 'Motion sensor becomes available', to: 'setup' }],
    assumptions: ['SIM-12', 'SIM-13', 'ASM-19'],
    requirements: ['FR-10', 'NFR-8'],
  },
})

const t05 = onlyReachable({
  id: 'wrs-t05',
  title: 'T05. Possible fall, cancelled',
  wrsTest: {
    scenario: 'Simulate fall, then cancel',
    expected: 'No outbound emergency request',
    requirements: 'FR-13, NFR-10',
    howToRun: 'Pick a waiting time, start walking, simulate a fall, and choose I am OK before time runs out.',
  },
  start: 'setup',
  steps: {
    setup: ({ saved }: StepContext): Step => {
      const contact = allowedContacts(saved)[0]
      return {
        status: 'confirm',
        title: 'Fall alert setting',
        speech: contact
          ? `If a possible fall gets no answer, when should I ask ${contact.short} for help? Choose a wait, or never send. This is a student prototype, not an emergency system.`
          : 'You have not allowed a support contact, so I will not ask anyone automatically. This is a student prototype, not an emergency system.',
        choices: [
          ...(contact
            ? FALL_WAITS.map((s) => ({ label: `${s} seconds`, to: `walk_${s}`, say: [`${s}`], primary: false }))
            : []),
          { label: 'Never send', to: 'walk_never', say: ['never'] },
          cancel(),
        ],
        events: [
          { label: 'Motion sensor permission is denied', to: 'noMotionDenied' },
          { label: 'Motion sensor is temporarily unavailable', to: 'noMotionUnavailable' },
        ],
        assumptions: ['SIM-13', 'DEC-17', 'DEC-27', 'ASM-14'],
        requirements: ['FR-13', 'NFR-10', 'NFR-12'],
      }
    },
    ...noMotion('noMotionDenied', 'Motion permission is denied.'),
    ...noMotion('noMotionUnavailable', 'The sensor is temporarily unavailable.'),
    ...Object.assign({}, ...[...FALL_WAITS, null].map(falls)),
    autoRequest: ({ saved }: StepContext): Step => {
      // Reached only from a timed wait, which is offered only when a contact is allowed.
      const contact = allowedContacts(saved)[0] ?? contacts[0]
      return {
        status: 'paused',
        title: 'No answer. Connecting',
        simulated: 'fall',
        detail: 'Not connected yet. Location not included.',
        speech: `You did not answer. Connecting to ${contact.name}. You are not connected yet. Your request does not include your location.`,
        choices: [{ label: 'Cancel request', to: 'helpEnded', say: ['cancel', 'stop', "I'm OK"], exit: true }],
        events: [
          { label: `${contact.short} answers`, to: `helpConnected${contact.key}` },
          { label: `${contact.short} cannot be reached`, to: `helpFailed${contact.key}` },
        ],
        assumptions: ['SIM-6', 'DEC-18', 'DEC-27', 'DEC-11'],
        requirements: ['FR-7', 'FR-12', 'NFR-11'],
      }
    },
    ...arrivedSteps('arrived', 'Room 40', ground(places.door40), 'right', startOver('setup')),
    stopped: stoppedStep(startOver('setup')),
    ...helpSteps(),
  },
})

/* T06: asking for help when the request cannot be delivered. */

const noNetwork = {
  assumptions: ['SIM-11', 'SIM-6', 'DEC-19'],
  requirements: ['FR-12', 'NFR-11'],
  simulated: 'network loss' as const,
}

function offlineHelp(): Record<string, StepDefinition> {
  const steps: Record<string, StepDefinition> = {
    offHelp: ({ saved }: StepContext): Step => {
      const allowed = allowedContacts(saved)
      return {
        status: 'confirm',
        title: allowed.length ? 'Who should help?' : 'No support contacts',
        detail: 'You are offline.',
        speech: `You are offline. ${allowed.length ? contactQuestion(allowed) : NO_CONTACTS}`,
        choices: [
          ...allowed.map((c) => ({ label: c.button, to: `offConfirm${c.key}`, say: c.say, primary: false })),
          cancel('offCancelled'),
        ],
        ...noNetwork,
        assumptions: [...noNetwork.assumptions, 'DEC-27'],
      }
    },
    offCancelled: {
      status: 'paused',
      title: 'No request sent',
      detail: 'No one was contacted.',
      speech: 'I did not contact anyone. Guidance stays paused.',
      choices: [{ label: 'Get help', to: 'offHelp', say: ['help'] }, stopGuidance],
      ...noNetwork,
    },
  }
  for (const c of contacts) {
    steps[`offConfirm${c.key}`] = {
      status: 'confirm',
      title: `Request help from ${c.short}?`,
      detail: 'You are offline.',
      speech: `You chose ${c.name}. Do you want to request help? Say confirm.`,
      choices: [{ label: 'Confirm request', to: `offNotSent${c.key}`, say: ['confirm', 'yes'] }, cancel('offCancelled')],
      ...noNetwork,
    }
    steps[`offNotSent${c.key}`] = {
      status: 'paused',
      title: 'Not sent',
      detail: 'Request status: could not be started.',
      speech: 'I could not send your request because there is no network. No one has received it.',
      choices: [
        { label: 'Try again', to: `offNotSent${c.key}`, say: ['retry'] },
        cancel('offCancelled'),
      ],
      events: [{ label: 'Network returns', to: `backOnline${c.key}` }],
      ...noNetwork,
    }
    // Nothing is queued: the user must ask again once the network is back.
    steps[`backOnline${c.key}`] = {
      status: 'confirm',
      title: 'Network is back',
      detail: 'Nothing has been sent.',
      speech: 'The network is back. I have not sent anything. Do you want to request help now?',
      choices: [{ label: 'Request help', to: `helpConfirm${c.key}`, say: ['yes', 'help'] }, cancel('helpCancelled')],
      ...noNetwork,
    }
  }
  return steps
}

function onlineHelpThatCanDrop(): Record<string, StepDefinition> {
  const steps = helpSteps()
  for (const c of contacts) {
    for (const suffix of [c.key, `${c.key}Shared`]) {
      const calling = steps[`helpCalling${suffix}`] as Step
      steps[`helpCalling${suffix}`] = {
        ...calling,
        events: [...(calling.events ?? []), { label: 'Network drops while connecting', to: `dropped${c.key}` }],
      }
    }
    steps[`dropped${c.key}`] = {
      status: 'paused',
      title: 'Request failed',
      detail: 'Delivery is not confirmed.',
      speech: 'The network dropped and your request failed. I cannot confirm that anyone received it.',
      choices: [{ label: 'Try again', to: `offNotSent${c.key}`, say: ['retry'] }, cancel('helpEnded')],
      ...noNetwork,
    }
  }
  return steps
}

const t06: Scenario = {
  id: 'wrs-t06',
  title: 'T06. Help with no network',
  wrsTest: {
    scenario: 'Request assistance with unavailable network',
    expected: 'No false "delivered" confirmation',
    requirements: 'FR-12, NFR-11',
    howToRun: 'Get help, choose a contact, and confirm. To drop the network mid-request, first use the event at the start.',
  },
  start: 'offline',
  steps: {
    offline: {
      status: 'paused',
      title: 'You are offline',
      detail: 'Guidance is paused.',
      speech: 'You are offline and guidance is paused. Say help to reach a support contact.',
      choices: [{ label: 'Get help', to: 'offHelp', say: ['help'] }, stopGuidance],
      events: [{ label: 'Network is on when you ask', to: 'help' }],
      ...noNetwork,
    },
    ...offlineHelp(),
    ...onlineHelpThatCanDrop(),
    stopped: stoppedStep(startOver('offline')),
  },
}

/* T08: routine tracking and its history. */

const history = { assumptions: ['SIM-14', 'DEC-20', 'SIM-4'], requirements: ['FR-14', 'NFR-9'] }
const savedTrips = (n: number) => `${n} saved ${n === 1 ? 'trip' : 'trips'}`
const done: Choice = { label: 'Done', to: 'home' }

const trackingHome = ({ saved, trips }: StepContext): Step => {
  const on = saved.trackRoutines
  return {
    status: 'ready',
    title: `Tracking is ${on ? 'on' : 'off'}`,
    detail: `${savedTrips(trips)}.`,
    speech: `Routine tracking is ${on ? 'on' : 'off'}. You have ${savedTrips(trips)}.`,
    choices: [
      {
        label: on ? 'Stop tracking' : 'Start tracking',
        say: [on ? 'turn tracking off' : 'turn tracking on'],
        to: 'savingTracking',
        update: ({ draft }) => ({ ...draft, trackRoutines: !on }),
        primary: false,
      },
      { label: 'Take a trip', to: 'trip' },
      { label: 'Delete history', to: 'confirmDelete' },
    ],
    ...history,
  }
}

const waiting = (title: string, speech: string, request: Step['request']): Step => ({
  status: 'confirm',
  title,
  speech,
  choices: [],
  request,
  ...history,
})

const outcome = (status: Step['status'], title: string, speech: string, choices = [done]) =>
  ({ saved, trips }: StepContext): Step => ({
    status,
    title,
    detail: `Tracking ${saved.trackRoutines ? 'on' : 'off'}. ${savedTrips(trips)}.`,
    speech: `${speech} You have ${savedTrips(trips)}.`,
    choices,
    ...history,
  })

const t08: Scenario = {
  id: 'wrs-t08',
  title: 'T08. Routine tracking off',
  wrsTest: {
    scenario: 'Turn routine tracking off',
    expected: 'No new user routine records saved',
    requirements: 'FR-14, NFR-9',
    howToRun:
      'Turn tracking on and take a trip: one record appears. Turn it off and take another: the count must not change.',
  },
  start: 'home',
  steps: {
    home: trackingHome,
    savingTracking: waiting('Saving…', 'Saving your choice.', {
      kind: 'savePreferences',
      ok: 'home',
      failed: 'trackingFailed',
    }),
    trackingFailed: outcome('paused', 'Not changed', 'I could not confirm the change.'),
    ...leg({
      id: 'trip',
      title: 'Walk to Room 40',
      speech: 'Walk ahead 10 steps, then turn left.',
      map: onRoute(places.entrance),
      next: { label: 'Stevie reaches the door of Room 40', to: 'recording' },
      ...walking,
    }),
    recording: waiting('You have arrived', 'You have arrived at Room 40.', {
      kind: 'recordTrip',
      destination: 'Room 40',
      ok: 'recorded',
      skipped: 'notRecorded',
      failed: 'recordFailed',
    }),
    recorded: outcome('arrived', 'Trip saved', 'This trip was saved to your history.'),
    notRecorded: outcome('arrived', 'Nothing saved', 'Routine tracking is off, so this trip was not saved.'),
    recordFailed: outcome('paused', 'Trip not confirmed', 'I could not confirm whether this trip was saved.'),
    confirmDelete: outcome('confirm', 'Delete history?', 'This removes every saved trip.', [
      { label: 'Delete', to: 'deleting', say: ['yes'], guarded: true },
      cancel('home'),
    ]),
    deleting: waiting('Deleting…', 'Deleting your history.', {
      kind: 'deleteTrips',
      ok: 'deleted',
      failed: 'deleteFailed',
    }),
    deleted: outcome('ready', 'History deleted', 'Your history was deleted.'),
    deleteFailed: outcome('paused', 'Not confirmed', 'I could not confirm that your history was deleted.'),
    stopped: stoppedStep(done),
    ...helpSteps(),
  },
}

/* T07 reuses the classroom trip. Only a person using a screen reader can judge it. */

const t07: Scenario = {
  id: 'wrs-t07',
  title: 'T07. Screen reader check',
  wrsTest: {
    scenario: 'Navigate core flow through screen reader',
    expected: 'Destination, instructions and cancellation accessible',
    requirements: 'NFR-2, NFR-3, FR-1',
    howToRun:
      'Manual check. Turn Spoken output off, start Windows Narrator or NVDA, and follow docs/T07-screen-reader-check.md.',
  },
  start: classroom.start,
  steps: classroom.steps,
}

export const wrsTests: Scenario[] = [t01, t02, t03, t04, t05, t06, t07, t08]
