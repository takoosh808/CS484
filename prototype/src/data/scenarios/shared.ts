import type { Choice, HapticId, MapState, SimEvent, Step, StepContext, StepDefinition } from '../../engine/types.ts'
import { placeName } from '../building.ts'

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

/**
 * Arrival, with an offer to save the room (Phase II WRS screen S4).
 *
 * @param id The arrival step. The steps for saving take their names from it.
 * @param room The full room name, such as "Room 40".
 */
export function arrivedSteps(
  id: string,
  room: string,
  map: MapState,
  side: string,
  restart: Choice,
): Record<string, StepDefinition> {
  const saving = { assumptions: ['DEC-26', 'SIM-4'], requirements: ['FR-1'] }
  const save: Choice = { label: 'Save this place', to: `${id}Save`, say: ['save this location', 'save place'] }
  return {
    [id]: ({ places }: StepContext): Step => {
      const saved = places.includes(room)
      return {
        status: 'arrived',
        title: 'You have arrived',
        detail: `${room} is on your ${side}.`,
        speech: `You have arrived. ${room} is on your ${side}.${saved ? '' : ' You can save this place.'}`,
        haptic: 'arrived',
        map,
        visit: room,
        choices: saved ? [restart] : [restart, { ...save, primary: false }],
        assumptions: ['SIM-1', 'SIM-2', 'DEC-26'],
        requirements: ['FR-4', 'NFR-3'],
      }
    },
    [`${id}Save`]: {
      status: 'confirm',
      title: 'Saving…',
      speech: `Saving ${room}.`,
      map,
      choices: [],
      request: { kind: 'savePlace', destination: room, ok: `${id}Saved`, failed: `${id}SaveFailed` },
      ...saving,
    },
    [`${id}Saved`]: {
      status: 'arrived',
      title: 'Place saved',
      detail: `${room} is saved.`,
      speech: `${room} is now one of your saved places.`,
      map,
      choices: [restart],
      ...saving,
    },
    [`${id}SaveFailed`]: {
      status: 'paused',
      title: 'Place not saved',
      speech: `I could not confirm that ${room} was saved.`,
      map,
      choices: [{ label: 'Try again', to: `${id}Save` }, restart],
      ...saving,
    },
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
  // Where this stretch of walking began: the last position THEIA could trust.
  const lastKnown = placeName(map.user, map.floor)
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
      detail: `Last known: ${lastKnown}. Stay where you are.`,
      speech: `I am not sure where you are. Guidance is paused. My last known point was ${lastKnown}. It may be out of date, so I will not guide you back to it. Stay where you are. You can get help or stop.`,
      map: unknown,
      simulated: 'location loss',
      choices: [getHelp, stopGuidance],
      events: [{ label: 'Location is confirmed again', to: found }],
      assumptions: ['DEC-1', 'DEC-25', 'SIM-1', 'ASM-8'],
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
