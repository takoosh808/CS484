import type { Choice, HapticId, MapState, SimEvent, Step } from '../../engine/types.ts'

export const stopGuidance: Choice = { label: 'Stop guidance', to: 'stopped', say: ['stop'], exit: true }
export const getHelp: Choice = { label: 'Get help', to: 'help', say: ['help'] }

export function stoppedStep(restart: Choice): Step {
  return {
    status: 'ready',
    title: 'Guidance stopped',
    speech: 'Guidance has stopped.',
    choices: [restart],
    assumptions: ['DEC-7'],
    requirements: ['FR-4'],
  }
}

/** @param room The full room name, such as "Room 40". */
export function arrivedStep(room: string, map: MapState, side: string, restart: Choice): Step {
  return {
    status: 'arrived',
    title: 'You have arrived',
    detail: `${room} is on your ${side}.`,
    speech: `You have arrived. ${room} is on your ${side}.`,
    haptic: 'arrived',
    map,
    visit: room,
    choices: [restart],
    assumptions: ['SIM-1', 'SIM-2'],
    requirements: ['FR-4', 'NFR-3'],
  }
}

export interface Leg {
  id: string
  title: string
  detail?: string
  speech: string
  haptic?: HapticId
  map: MapState
  /** What happens when the user makes progress. Omitted where the user chooses what happens. */
  next?: SimEvent
  extraEvents?: SimEvent[]
  assumptions: string[]
  requirements: string[]
}

/**
 * A walking instruction, plus what happens if location is lost during it.
 * After recovery THEIA waits for the user before it gives any direction again.
 */
export function leg({ id, next, extraEvents = [], map, ...rest }: Leg): Record<string, Step> {
  const lost = `${id}Lost`
  const found = `${id}Found`
  const unknown: MapState = { ...map, route: undefined, uncertain: true }
  return {
    [id]: {
      ...rest,
      status: 'guiding',
      map,
      // Help is one press away while walking (WRS NFR-6).
      choices: [{ ...getHelp, primary: false }, stopGuidance],
      assumptions: rest.haptic ? rest.assumptions : [...rest.assumptions, 'DEC-21'],
      requirements: [...rest.requirements, 'NFR-6'],
      events: [...(next ? [next] : []), ...extraEvents, { label: 'Location becomes uncertain', to: lost }],
    },
    [lost]: {
      status: 'paused',
      title: 'Guidance paused',
      detail: 'Your location is uncertain. Stay where you are.',
      speech: 'I am not sure where you are. Guidance is paused. Stay where you are. You can get help or stop.',
      map: unknown,
      simulated: 'location loss',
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
