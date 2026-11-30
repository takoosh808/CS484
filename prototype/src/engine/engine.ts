import { defaultUser, type Preferences } from '../data/user.ts'
import type { Action, DraftUpdate, LogEntry, Scenario, SessionState, Step, StepContext } from './types.ts'

export const REPEAT_PHRASES = ['repeat', 'say that again']

export const normalize = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim()

export function getStep(
  scenario: Scenario,
  stepId: string,
  context: StepContext = defaultContext(),
): Step {
  const step = scenario.steps[stepId]
  if (!step) throw new Error(`Scenario "${scenario.id}" has no step "${stepId}"`)
  return typeof step === 'function' ? step(context) : step
}

export function defaultContext(saved: Preferences = defaultUser().preferences): StepContext {
  return { saved, draft: saved }
}

export const contextFor = (state: SessionState, saved: Preferences): StepContext => ({
  saved,
  draft: state.draft ?? saved,
})

function append(log: LogEntry[], ...entries: Omit<LogEntry, 'id'>[]): LogEntry[] {
  const next = log.length ? log[log.length - 1].id + 1 : 1
  return [...log, ...entries.map((entry, i) => ({ ...entry, id: next + i }))]
}

export function createSession(
  scenario: Scenario,
  utteranceId = 1,
  saved: Preferences = defaultUser().preferences,
): SessionState {
  const step = getStep(scenario, scenario.start, defaultContext(saved))
  return {
    stepId: scenario.start,
    draft: null,
    utterance: { id: utteranceId, text: step.speech, haptic: step.haptic },
    log: [{ id: 1, actor: 'theia', text: step.speech }],
  }
}

/** Moves along a button, command or event, applying any change to the draft first. */
function follow(
  scenario: Scenario,
  state: SessionState,
  link: { to: string; update?: DraftUpdate },
  saved: Preferences,
  cause: Omit<LogEntry, 'id'>,
): SessionState {
  const draft = link.update ? link.update(contextFor(state, saved)) : state.draft
  const step = getStep(scenario, link.to, { saved, draft: draft ?? saved })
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
    utterance: { id: state.utterance.id + 1, text: reply, haptic },
    log: append(state.log, { actor: 'user', text: said }, { actor: 'theia', text: reply }),
  }
}

export function transition(
  scenario: Scenario,
  state: SessionState,
  action: Action,
  saved: Preferences = defaultUser().preferences,
): SessionState {
  const step = getStep(scenario, state.stepId, contextFor(state, saved))

  switch (action.type) {
    case 'choose': {
      const choice = step.choices[action.index]
      return choice ? follow(scenario, state, choice, saved, { actor: 'user', text: choice.label }) : state
    }
    case 'event': {
      const event = step.events?.[action.index]
      return event ? follow(scenario, state, event, saved, { actor: 'simulation', text: event.label }) : state
    }
    case 'saveResult': {
      // A late answer for a save the user has already left must not move them.
      if (!step.save) return state
      const link = action.ok ? { to: step.save.ok, update: () => null } : { to: step.save.failed }
      const cause = action.ok ? 'Server saved the settings' : 'Server did not save the settings'
      return follow(scenario, state, link, saved, { actor: 'simulation', text: cause })
    }
    case 'repeat':
      return respond(state, 'Repeat', step.speech, step.haptic)
    case 'command': {
      const said = normalize(action.text)
      if (!said) return state
      const index = step.choices.findIndex((choice) =>
        [choice.label, ...(choice.say ?? [])].some((phrase) => normalize(phrase) === said),
      )
      if (index >= 0) return transition(scenario, state, { type: 'choose', index }, saved)
      if (REPEAT_PHRASES.includes(said)) return transition(scenario, state, { type: 'repeat' }, saved)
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
