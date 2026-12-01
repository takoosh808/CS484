/* Behaviors added to follow version 2.0 of the Phase II WRS. */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { createStore, invalidFields } from '../server/store.ts'
import { scenarios } from '../src/data/scenarios/index.ts'
import { defaultUser, type Preferences } from '../src/data/user.ts'
import {
  contextFor,
  createSession,
  defaultData,
  getStep,
  isCommand,
  saysAloud,
  transition,
} from '../src/engine/engine.ts'
import type { Action, Scenario, SessionState, UserData } from '../src/engine/types.ts'

const byId = (id: string) => scenarios.find((s) => s.id === id)!
const classroom = byId('classroom')
const data = (patch: Partial<Preferences> = {}, rest: Partial<UserData> = {}): UserData => ({
  ...defaultData(),
  ...rest,
  preferences: { ...defaultData().preferences, ...patch },
})
const stepOf = (s: Scenario, id: string, d = data()) => getStep(s, id, contextFor({ ...createSession(s), stepId: id }, d))
const labels = (s: Scenario, id: string, d = data()) => stepOf(s, id, d).choices.map((c) => c.label)

/** Presses buttons by label, or presenter events with a leading "!". */
function play(s: Scenario, moves: string[], d = data(), from?: string) {
  let state: SessionState = { ...createSession(s, 1, d), ...(from ? { stepId: from } : {}) }
  for (const move of moves) {
    const step = getStep(s, state.stepId, contextFor(state, d))
    const event = move.startsWith('!')
    const list: { label: string }[] = event ? (step.events ?? []) : step.choices
    const index = list.findIndex((item) => item.label === (event ? move.slice(1) : move))
    if (index < 0) throw new Error(`no "${move}" on ${state.stepId}`)
    const action: Action = { type: event ? 'event' : 'choose', index }
    state = transition(s, state, action, d)
  }
  return state
}

const folder = mkdtempSync(join(tmpdir(), 'theia-v2-'))
afterAll(() => rmSync(folder, { recursive: true, force: true }))

describe('starting position (WRS screen S1)', () => {
  it('announces an estimated position and waits for the user to confirm it', () => {
    const step = stepOf(classroom, 'askStart')
    expect(step.speech).toContain('I think you are at the main entrance, on floor 0')
    expect(step.choices.map((c) => c.label)).toEqual(['Main entrance', 'I am not sure'])
  })

  it('claims no position when there is no estimate', () => {
    const state = play(classroom, ['!THEIA cannot estimate the position'])
    const step = getStep(classroom, state.stepId)
    expect(step.speech).toContain('I cannot tell where you are')
    expect(step.speech).not.toContain('main entrance')
    expect(step.map?.uncertain).toBe(true)
  })
})

describe('lost position names the last known point without guiding back', () => {
  const lost = scenarios.flatMap((s) =>
    Object.keys(s.steps)
      .filter((id) => id.endsWith('Lost'))
      .map((id) => ({ s, id, step: stepOf(s, id) })),
  )

  it.each(lost.map((l) => [`${l.s.id} ${l.id}`, l] as const))('%s', (_name, { step }) => {
    expect(step.speech).toContain('My last known point was')
    expect(step.speech).toContain('may be out of date')
    expect(step.speech).not.toMatch(/turn (left|right|around)|walk (ahead|back|\d)|go back/i)
    expect(step.speech).not.toContain('a hallway.')
    expect(step.haptic).toBeUndefined()
  })

  it('says so for a lost visitor too', () => {
    expect(stepOf(byId('lost-visitor'), 'lost').speech).toContain('My last known point was')
  })
})

describe('saved places (WRS screens S2 and S4)', () => {
  it('offers to save a room on arrival until it is saved', () => {
    expect(labels(classroom, 'arrived40')).toEqual(['Plan a new trip', 'Save this place'])
    expect(labels(classroom, 'arrived40', data({}, { places: ['Room 40'] }))).toEqual(['Plan a new trip'])
  })

  it('offers it at every arrival that shows the arrival screen', () => {
    for (const s of scenarios) {
      for (const id of Object.keys(s.steps)) {
        const step = stepOf(s, id)
        if (step.visit) expect(step.choices.map((c) => c.label), `${s.id} ${id}`).toContain('Save this place')
      }
    }
  })

  it('asks the server to save, and says saved only after it confirms', () => {
    let state = play(classroom, ['Save this place'], data(), 'arrived40')
    expect(getStep(classroom, state.stepId).request).toMatchObject({ kind: 'savePlace', destination: 'Room 40' })
    const failed = transition(classroom, state, { type: 'requestResult', outcome: 'failed' }, data())
    expect(getStep(classroom, failed.stepId).title).toBe('Place not saved')
    state = transition(classroom, state, { type: 'requestResult', outcome: 'ok' }, data())
    expect(getStep(classroom, state.stepId).title).toBe('Place saved')
    expect(getStep(classroom, state.stepId).visit).toBeUndefined()
  })

  it('shows saved places as a way to choose a room, and still confirms it', () => {
    expect(labels(classroom, 'askDestination')).not.toContain('Saved places')
    const mine = data({}, { places: ['Room 240'] })
    const state = play(classroom, ['Saved places', 'Room 240'], mine, 'askDestination')
    expect(state.stepId).toBe('confirm_2')
  })

  it('needs removal to be said twice by voice', () => {
    const mine = data({}, { places: ['Room 40'] })
    const at = { ...createSession(classroom), stepId: 'savedPlaces' }
    const voice: Action = { type: 'command', text: 'forget saved places', source: 'voice' }
    const once = transition(classroom, at, voice, mine)
    expect(once.stepId).toBe('savedPlaces')
    expect(transition(classroom, once, voice, mine).stepId).toBe('forgetting')
  })

  it('keeps places on the server without routine tracking, until removed or reset', () => {
    const store = createStore(join(folder, 'places.json'))
    store.savePlace('Room 40')
    store.savePlace('Room 140')
    expect(store.savePlace('Room 40').places).toEqual(['Room 140', 'Room 40'])
    expect(store.read().preferences.trackRoutines).toBe(false)
    expect(store.read().trips).toEqual([])
    expect(store.forgetPlaces().places).toEqual([])
    store.savePlace('Room 40')
    expect(store.reset().places).toEqual([])
  })
})

describe('only allowed support contacts are offered or contacted', () => {
  const none = data({ contactJordan: false, contactDesk: false })
  const deskOnly = data({ contactJordan: false })
  const helpScreens = scenarios.flatMap((s) => ['help', 'offHelp'].filter((id) => s.steps[id]).map((id) => ({ s, id })))

  it('offers nobody when nobody is allowed', () => {
    for (const { s, id } of helpScreens) {
      expect(labels(s, id, none), `${s.id} ${id}`).toEqual(['Cancel'])
      expect(stepOf(s, id, none).speech).toContain('cannot send a request')
    }
  })

  it('offers only the allowed contact', () => {
    for (const { s, id } of helpScreens) {
      expect(labels(s, id, deskOnly), `${s.id} ${id}`).toEqual(['Access desk', 'Cancel'])
      expect(stepOf(s, id, deskOnly).speech).not.toContain('Jordan')
    }
  })

  it('never suggests a contact the user did not allow after a failure', () => {
    expect(labels(classroom, 'helpFailedDesk', deskOnly)).toEqual(['Try again', 'Cancel'])
    expect(labels(classroom, 'helpFailedDesk')).toEqual(['Try Jordan', 'Cancel'])
  })

  const t05 = byId('wrs-t05')

  it('offers no timed fall alert without a contact, and contacts nobody', () => {
    expect(labels(t05, 'setup', none)).toEqual(['Never send', 'Cancel'])
    const fall = stepOf(t05, 'fall_15', none)
    expect(fall.timeout).toBeUndefined()
    expect(fall.events).toBeUndefined()
    expect(fall.speech).toContain('I will not contact anyone unless you ask')
  })

  it('alerts the allowed contact when Jordan is not allowed', () => {
    expect(stepOf(t05, 'fall_15', deskOnly).speech).toContain('I will ask Campus access desk')
    const step = stepOf(t05, 'autoRequest', deskOnly)
    expect(step.speech).not.toContain('Jordan')
    expect(step.events!.map((e) => e.to)).toEqual(['helpConnectedDesk', 'helpFailedDesk'])
    for (const e of step.events!) expect(t05.steps[e.to]).toBeDefined()
  })
})

describe('getting started', () => {
  const setup = byId('getting-started')

  it('opens with the safety notice (NFR-12)', () => {
    expect(stepOf(setup, 'welcome').speech).toContain('not a certified medical device')
  })

  it('collects the map, guidance mode and contacts, and saves only on request', () => {
    const state = play(setup, ['I understand', 'Continue', 'Demo building', 'Vibration turns', 'No', 'Yes, allow'])
    expect(state.stepId).toBe('review')
    expect(state.draft).toMatchObject({ guidanceMode: 'vibration', contactJordan: false, contactDesk: true })
    const saving = play(setup, ['Save setup'], data(), 'review')
    expect(getStep(setup, saving.stepId).request?.kind).toBe('savePreferences')
  })

  it('discards everything on cancel', () => {
    expect(play(setup, ['I understand', 'Continue', 'Demo building', 'Audio only', 'Cancel']).draft).toBeNull()
  })

  it('turns vibration on if turn cues are to be vibration', () => {
    const state = play(setup, ['I understand', 'Continue', 'Demo building', 'Vibration turns'], data({ vibration: 'off' }))
    expect(state.draft?.vibration).toBe('high')
  })

  it('is accepted by the server', () => {
    expect(invalidFields({ guidanceMode: 'audio', contactJordan: false, contactDesk: true, timedSuggestions: true })).toEqual([])
    expect(invalidFields({ guidanceMode: 'loud' })).toEqual(['guidanceMode'])
    expect(defaultUser().preferences.shareLocation).toBe(false)
    expect(defaultUser().preferences.trackRoutines).toBe(false)
  })
})

describe('vibration for turns leaves out only a bare turn', () => {
  const prefs = data({ guidanceMode: 'vibration' }).preferences
  const spoken = scenarios.flatMap((s) =>
    Object.keys(s.steps).map((id) => {
      const step = stepOf(s, id)
      return { text: step.speech, haptic: step.haptic, aloud: saysAloud(prefs, { id: 1, text: step.speech, haptic: step.haptic }) }
    }),
  )

  it('is silent for nothing but "Turn left now." and "Turn right now."', () => {
    const silent = [...new Set(spoken.filter((m) => !m.aloud).map((m) => m.text))].sort()
    expect(silent).toEqual(['Turn left now.', 'Turn right now.'])
  })

  it('speaks everything in other modes, or with vibration off', () => {
    const turn = { id: 1, text: 'Turn left now.', haptic: 'left' as const }
    expect(saysAloud(data().preferences, turn)).toBe(true)
    expect(saysAloud(data({ guidanceMode: 'vibration', vibration: 'off' }).preferences, turn)).toBe(true)
  })
})

describe('timed routine suggestion (OP-08)', () => {
  const routines = byId('routines')
  const at = (d: UserData) => getStep(routines, 'timeUp', contextFor(createSession(routines), d))
  const suggestion = { destination: 'Room 140', reason: 'it is next' }

  it('suggests at the set time only when the alert is on and there is something to suggest', () => {
    expect(at(data({ timedSuggestions: true, trackRoutines: true }, { suggestion })).title).toBe('Go to Room 140?')
    expect(at(data({ trackRoutines: true }, { suggestion })).speech).toBe('The 8:45 alert is off.')
    expect(at(data({ timedSuggestions: true })).speech).toContain('tracking is off')
  })

  it('never starts guidance', () => {
    const step = at(data({ timedSuggestions: true, trackRoutines: true }, { suggestion }))
    expect(step.choices.map((c) => c.to)).toEqual(['accepted', 'home'])
  })
})

describe('hands-free listening acts only on commands', () => {
  const walk = stepOf(classroom, 'walk')

  it.each(['stop guidance', 'Stop.', 'repeat', 'get help', 'help', 'safety notice', 'sensor status'])('acts on "%s"', (phrase) => {
    expect(isCommand(classroom, walk, phrase)).toBe(true)
  })

  it.each(['I think we should stop guidance soon', 'what a nice day', 'Walk ahead 10 steps, then turn left.', ''])(
    'ignores "%s"',
    (phrase) => {
      expect(isCommand(classroom, walk, phrase)).toBe(false)
    },
  )

  it('ignores every message THEIA itself says, in case the microphone hears it', () => {
    for (const s of scenarios) {
      for (const id of Object.keys(s.steps)) {
        const step = stepOf(s, id)
        expect(isCommand(s, step, step.speech), `${s.id} ${id}`).toBe(false)
      }
    }
  })
})
