import type { Action, LogEntry, Scenario, SessionState, Step } from './types.ts'

export const REPEAT_PHRASES = ['repeat', 'say that again']

export const normalize = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim()

export function getStep(scenario: Scenario, stepId: string): Step {
  const step = scenario.steps[stepId]
  if (!step) throw new Error(`Scenario "${scenario.id}" has no step "${stepId}"`)
  return step
}

function append(log: LogEntry[], ...entries: Omit<LogEntry, 'id'>[]): LogEntry[] {
  const next = log.length ? log[log.length - 1].id + 1 : 1
  return [...log, ...entries.map((entry, i) => ({ ...entry, id: next + i }))]
}

export function createSession(scenario: Scenario, utteranceId = 1): SessionState {
  const step = getStep(scenario, scenario.start)
  return {
    stepId: scenario.start,
    utterance: { id: utteranceId, text: step.speech, haptic: step.haptic },
    log: [{ id: 1, actor: 'theia', text: step.speech }],
  }
}

function enter(
  scenario: Scenario,
  state: SessionState,
  stepId: string,
  cause: Omit<LogEntry, 'id'>,
): SessionState {
  const step = getStep(scenario, stepId)
  return {
    stepId,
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
    utterance: { id: state.utterance.id + 1, text: reply, haptic },
    log: append(state.log, { actor: 'user', text: said }, { actor: 'theia', text: reply }),
  }
}

export function transition(scenario: Scenario, state: SessionState, action: Action): SessionState {
  const step = getStep(scenario, state.stepId)

  switch (action.type) {
    case 'choose': {
      const choice = step.choices[action.index]
      return choice ? enter(scenario, state, choice.to, { actor: 'user', text: choice.label }) : state
    }
    case 'event': {
      const event = step.events?.[action.index]
      return event ? enter(scenario, state, event.to, { actor: 'simulation', text: event.label }) : state
    }
    case 'repeat':
      return respond(state, 'Repeat', step.speech, step.haptic)
    case 'command': {
      const said = normalize(action.text)
      if (!said) return state
      const index = step.choices.findIndex((choice) =>
        [choice.label, ...(choice.say ?? [])].some((phrase) => normalize(phrase) === said),
      )
      if (index >= 0) return transition(scenario, state, { type: 'choose', index })
      if (REPEAT_PHRASES.includes(said)) return transition(scenario, state, { type: 'repeat' })
      const options = [...step.choices.map((choice) => choice.label), 'Repeat'].join(', ')
      // An unrecognized command must never move the user or vibrate like a direction.
      return respond(state, action.text.trim(), `I didn't understand that. You can say: ${options}.`, undefined)
    }
  }
}
