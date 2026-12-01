import { DISCLAIMER, HEALTH_DATA_NOTICE, NOTICE_PHRASES } from '../data/safety.ts'
import { defaultUser } from '../data/user.ts'
import type {
  Action,
  BackendRequest,
  DraftUpdate,
  LogEntry,
  Outcome,
  Scenario,
  SessionState,
  Step,
  StepContext,
  UserData,
} from './types.ts'

export const REPEAT_PHRASES = ['repeat', 'say that again']
export const SENSOR_PHRASES = ['sensor status', 'check sensors']

const NO_SENSOR_REPORT =
  'No sensors on this computer have been checked. Use the sensor panel to check them. Obstacles and falls in this prototype are simulated.'

export const normalize = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim()

export const defaultData = (): UserData => ({ preferences: defaultUser().preferences, trips: 0 })

/** Walking instructions may be repeated. Turn cues and warnings are never repeated on a timer. */
export const canRemind = (step: Step) => step.status === 'guiding' && !step.haptic

/** The position of the choice a phrase names, or -1. */
const matchChoice = (step: Step, said: string) =>
  step.choices.findIndex((choice) => [choice.label, ...(choice.say ?? [])].some((phrase) => normalize(phrase) === said))

/** Asking for help works from any active step, unless there is no network to send it. */
const offersHelp = (scenario: Scenario, step: Step) =>
  (step.status === 'guiding' || step.status === 'confirm') &&
  step.simulated !== 'network loss' &&
  Boolean(scenario.steps.help)

/** Whether a phrase would do something here. Hands-free listening ignores everything else. */
export function isCommand(scenario: Scenario, step: Step, text: string): boolean {
  const said = normalize(text)
  return (
    matchChoice(step, said) >= 0 ||
    [...REPEAT_PHRASES, ...SENSOR_PHRASES, ...NOTICE_PHRASES].includes(said) ||
    (said === 'help' && offersHelp(scenario, step))
  )
}

/**
 * Whether THEIA's own voice says a message. With vibration cues chosen, only a bare turn is
 * left to vibration, because it is the only message that vibration conveys completely.
 */
export function saysAloud(
  preferences: UserData['preferences'],
  utterance: SessionState['utterance'],
): boolean {
  if (preferences.guidanceMode !== 'vibration' || preferences.vibration === 'off') return true
  return utterance.text !== `Turn ${utterance.haptic} now.`
}

export function getStep(
  scenario: Scenario,
  stepId: string,
  context: StepContext = defaultContext(),
): Step {
  const step = scenario.steps[stepId]
  if (!step) throw new Error(`Scenario "${scenario.id}" has no step "${stepId}"`)
  return typeof step === 'function' ? step(context) : step
}

export function defaultContext(data: UserData = defaultData()): StepContext {
  return {
    saved: data.preferences,
    draft: data.preferences,
    trips: data.trips,
    schedule: data.schedule ?? 0,
    suggestion: data.suggestion ?? null,
    places: data.places ?? [],
  }
}

export const contextFor = (state: SessionState, data: UserData): StepContext => ({
  ...defaultContext(data),
  draft: state.draft ?? data.preferences,
})

function append(log: LogEntry[], ...entries: Omit<LogEntry, 'id'>[]): LogEntry[] {
  const next = log.length ? log[log.length - 1].id + 1 : 1
  return [...log, ...entries.map((entry, i) => ({ ...entry, id: next + i }))]
}

export function createSession(
  scenario: Scenario,
  utteranceId = 1,
  data: UserData = defaultData(),
): SessionState {
  const step = getStep(scenario, scenario.start, defaultContext(data))
  return {
    stepId: scenario.start,
    draft: null,
    utterance: { id: utteranceId, text: step.speech, haptic: step.haptic },
    log: [{ id: 1, actor: 'theia', text: step.speech }],
  }
}

/** Moves along a link, applying any change to the draft first. */
function follow(
  scenario: Scenario,
  state: SessionState,
  link: { to: string; update?: DraftUpdate },
  data: UserData,
  cause: Omit<LogEntry, 'id'>,
): SessionState {
  const draft = link.update ? link.update(contextFor(state, data)) : state.draft
  const step = getStep(scenario, link.to, contextFor({ ...state, draft }, data))
  return {
    stepId: link.to,
    draft,
    utterance: { id: state.utterance.id + 1, text: step.speech, haptic: step.haptic },
    log: append(state.log, cause, { actor: 'theia', text: step.speech }),
  }
}

/** THEIA speaks without changing step. */
function respond(
  state: SessionState,
  said: string,
  reply: string,
  haptic: SessionState['utterance']['haptic'],
): SessionState {
  return {
    ...state,
    heard: undefined,
    utterance: { id: state.utterance.id + 1, text: reply, haptic },
    log: append(state.log, { actor: 'user', text: said }, { actor: 'theia', text: reply }),
  }
}

const serverReplies: Record<BackendRequest['kind'], Record<Outcome, string>> = {
  savePreferences: {
    ok: 'Server saved the settings',
    skipped: 'Server did not save the settings',
    failed: 'Server did not confirm the settings',
  },
  recordTrip: {
    ok: 'Server saved the trip to history',
    skipped: 'Server saved nothing because tracking is off',
    failed: 'Server did not confirm the trip',
  },
  importSchedule: {
    ok: 'Server saved the schedule',
    skipped: 'Server saved nothing because tracking is off',
    failed: 'Server did not confirm the schedule',
  },
  savePlace: {
    ok: 'Server saved the place',
    skipped: 'Server did not save the place',
    failed: 'Server did not confirm the place',
  },
  forgetPlaces: {
    ok: 'Server removed the saved places',
    skipped: 'Server removed nothing',
    failed: 'Server did not confirm the removal',
  },
  deleteTrips: {
    ok: 'Server deleted the history',
    skipped: 'Server deleted nothing',
    failed: 'Server did not confirm the deletion',
  },
}

export function transition(
  scenario: Scenario,
  state: SessionState,
  action: Action,
  data: UserData = defaultData(),
): SessionState {
  const step = getStep(scenario, state.stepId, contextFor(state, data))

  switch (action.type) {
    case 'choose': {
      const choice = step.choices[action.index]
      return choice ? follow(scenario, state, choice, data, { actor: 'user', text: choice.label }) : state
    }
    case 'event': {
      const event = step.events?.[action.index]
      return event ? follow(scenario, state, event, data, { actor: 'simulation', text: event.label }) : state
    }
    case 'requestResult': {
      // A late answer for a request the user has already left must not move them.
      const { request } = step
      if (!request) return state
      const to = action.outcome === 'skipped' ? (request.skipped ?? request.failed) : request[action.outcome]
      const saved = request.kind === 'savePreferences' && action.outcome === 'ok'
      return follow(scenario, state, { to, update: saved ? () => null : undefined }, data, {
        actor: 'simulation',
        text: serverReplies[request.kind][action.outcome],
      })
    }
    case 'timeout': {
      if (!step.timeout || action.stepId !== state.stepId) return state
      return follow(scenario, state, step.timeout, data, {
        actor: 'simulation',
        text: `No answer within ${step.timeout.seconds} seconds`,
      })
    }
    case 'remind': {
      if (!canRemind(step) || action.stepId !== state.stepId) return state
      return {
        ...state,
        utterance: { id: state.utterance.id + 1, text: step.speech },
        log: append(state.log, { actor: 'theia', text: `Reminder: ${step.speech}` }),
      }
    }
    case 'repeat':
      return respond(state, 'Repeat', step.speech, step.haptic)
    case 'command': {
      const said = normalize(action.text)
      if (!said) return state
      const index = matchChoice(step, said)
      if (index >= 0) {
        const choice = step.choices[index]
        const again = state.heard?.stepId === state.stepId && state.heard.index === index
        // One misheard word must not send a request or delete anything.
        if (action.source === 'voice' && choice.guarded && !again) {
          const ask = `I heard "${choice.label}". To be sure, say it again, or press the button.`
          return { ...respond(state, action.text.trim(), ask, undefined), heard: { stepId: state.stepId, index } }
        }
        return transition(scenario, state, { type: 'choose', index }, data)
      }
      if (REPEAT_PHRASES.includes(said)) return transition(scenario, state, { type: 'repeat' }, data)
      if (SENSOR_PHRASES.includes(said)) {
        return respond(state, action.text.trim(), data.sensorReport ?? NO_SENSOR_REPORT, undefined)
      }
      if (NOTICE_PHRASES.includes(said)) {
        return respond(state, action.text.trim(), `${DISCLAIMER} ${HEALTH_DATA_NOTICE}`, undefined)
      }
      if (said === 'help' && offersHelp(scenario, step)) {
        return follow(scenario, state, { to: 'help' }, data, { actor: 'user', text: 'Help' })
      }
      const options = [...step.choices.map((choice) => choice.label), 'Repeat'].join(', ')
      // An unrecognized command must never move the user or vibrate like a direction.
      return respond(
        state,
        action.text.trim(),
        `I didn't understand that. Please say it again. You can say: ${options}.`,
        undefined,
      )
    }
  }
}
