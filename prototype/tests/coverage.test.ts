/* The requirements that the slide scenarios and WRS tests did not already exercise. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { suggestNext } from '../src/data/routine.ts'
import { DISCLAIMER } from '../src/data/safety.ts'
import { scenarios } from '../src/data/scenarios/index.ts'
import { routines } from '../src/data/scenarios/routines.ts'
import { defaultUser, type User } from '../src/data/user.ts'
import { canRemind, contextFor, createSession, defaultData, getStep, transition } from '../src/engine/engine.ts'
import type { Scenario, SessionState, UserData } from '../src/engine/types.ts'
import { summarize, type Sample } from '../src/latency.ts'

const byId = (id: string) => scenarios.find((s) => s.id === id)!
const classroom = byId('classroom')
const at = (s: Scenario, stepId: string): SessionState => ({ ...createSession(s), stepId })
const say = (s: Scenario, state: SessionState, text: string, data = defaultData()) =>
  transition(s, state, { type: 'command', text }, data)
const withPrefs = (patch: Partial<UserData['preferences']>): UserData => ({
  ...defaultData(),
  preferences: { ...defaultData().preferences, ...patch },
})
const everyStep = scenarios.flatMap((s) => Object.keys(s.steps).map((id) => ({ s, id, step: getStep(s, id) })))

describe('every WRS requirement is accounted for', () => {
  const table = readFileSync(new URL('../docs/requirements-coverage.md', import.meta.url), 'utf8')
  const all = [...Array.from({ length: 15 }, (_, i) => `FR-${i + 1}`), ...Array.from({ length: 13 }, (_, i) => `NFR-${i + 1}`)]
  const cited = new Set(everyStep.flatMap(({ step }) => step.requirements))
  // Met by the app as a whole, not by one screen. Each is explained in the coverage table.
  const appWide = ['NFR-1', 'NFR-13', 'FR-15']

  it.each(all)('%s has a row in the coverage table and is shown by a screen or the whole app', (id) => {
    expect(table).toMatch(new RegExp(`^\\| ${id} \\|`, 'm'))
    expect(cited.has(id) || appWide.includes(id)).toBe(true)
  })
})

describe('FR-6 saved floor-route preference', () => {
  const transfer = (floorRoute: 'ask' | 'elevator' | 'stairs') =>
    getStep(classroom, 'transfer_2', contextFor(createSession(classroom), withPrefs({ floorRoute })))

  it.each(['elevator', 'stairs'] as const)('highlights and announces a saved %s preference, but still asks', (route) => {
    const step = transfer(route)
    expect(step.choices.filter((c) => c.primary).map((c) => c.label.toLowerCase())).toEqual([route])
    expect(step.speech).toContain(`Your saved preference is the ${route}`)
    expect(step.choices.map((c) => c.label)).toEqual(['Elevator', 'Stairs', 'Cancel'])
  })

  it('highlights neither without a preference', () => {
    expect(transfer('ask').choices.some((c) => c.primary)).toBe(false)
  })

  it('can be changed in settings', () => {
    const settings = byId('settings')
    let state = createSession(settings)
    for (const word of ['settings', 'change settings', 'more settings', 'floor route']) state = say(settings, state, word)
    expect(state.draft?.floorRoute).toBe('elevator')
  })
})

describe('FR-8 routine history, schedule and suggestions', () => {
  const user = (patch: Partial<User>, track = true): User => ({
    ...defaultUser(),
    ...patch,
    preferences: { ...defaultUser().preferences, trackRoutines: track },
  })
  const trips = (...rooms: string[]) => rooms.map((destination) => ({ destination, at: '' }))

  it('suggests nothing while tracking is off, whatever is stored', () => {
    expect(suggestNext(user({ trips: trips('Room 40', 'Room 40'), schedule: ['Room 140'] }, false))).toBeNull()
  })

  it('follows the imported schedule and wraps around', () => {
    const schedule = ['Room 140', 'Room 240']
    expect(suggestNext(user({ schedule }))?.destination).toBe('Room 140')
    expect(suggestNext(user({ schedule, trips: trips('Room 140') }))?.destination).toBe('Room 240')
    expect(suggestNext(user({ schedule, trips: trips('Room 240') }))?.destination).toBe('Room 140')
  })

  it('otherwise suggests a room only once it has been visited twice', () => {
    expect(suggestNext(user({ trips: trips('Room 40') }))).toBeNull()
    expect(suggestNext(user({ trips: trips('Room 40', 'Room 140', 'Room 40') }))).toMatchObject({ destination: 'Room 40' })
  })

  it('accepting a suggestion does not start guidance', () => {
    const data: UserData = { ...withPrefs({ trackRoutines: true }), suggestion: { destination: 'Room 240', reason: 'x' } }
    const state = say(routines, say(routines, createSession(routines, 1, data), 'get suggestion', data), 'yes', data)
    expect(state.utterance.text).toContain('Room 240 is chosen. I have not started guidance')
    expect(getStep(routines, state.stepId, contextFor(state, data)).status).not.toBe('guiding')
  })

  it('marks every arrival at a classroom as a visit the history may record', () => {
    for (const { s, id, step } of everyStep.filter(({ step }) => step.title === 'You have arrived' && step.haptic)) {
      expect(step.visit, `${s.id} ${id}`).toMatch(/^Room \d+$/)
    }
  })
})

describe('FR-10 motion sensing', () => {
  const t02 = byId('wrs-t02')
  it.each(['permission is denied', 'temporarily unavailable'])('reports a motion sensor that is %s', (kind) => {
    const index = getStep(t02, 'ready').events!.findIndex((e) => e.label === `Motion sensor ${kind.startsWith('p') ? 'permission is denied' : 'is temporarily unavailable'}`)
    const off = transition(t02, createSession(t02), { type: 'event', index })
    expect(off.utterance.text).toMatch(/Motion sensing is unavailable.*cannot notice a possible fall.*Camera warnings and directions still work/)
    // Unrelated functions keep working (NFR-8): the walk with camera warnings is still offered.
    expect(say(t02, off, 'continue').stepId).toBe('walk')
  })

  it('offers no automatic fall alert without a motion sensor', () => {
    const t05 = byId('wrs-t05')
    const off = transition(t05, createSession(t05), { type: 'event', index: 0 })
    expect(off.utterance.text).toContain('I cannot notice a possible fall')
    expect(getStep(t05, off.stepId).choices.map((c) => c.label)).toEqual(['Get help', 'Cancel'])
  })
})

describe('FR-15 simulated events are labeled on the phone', () => {
  it.each([
    ['location loss', /Lost$|^stillLost$|^lost$/],
    ['obstacle', /^(blocked|noAlternative|detected)$/],
    ['fall', /^(fall_|safe_)|^autoRequest$/],
    ['help request', /^help/],
  ])('%s screens carry that label', (label, ids) => {
    const found = everyStep.filter(({ s, id }) => ids.test(id) && !(label !== 'location loss' && s.id === 'routines'))
    expect(found.length).toBeGreaterThan(0)
    for (const { s, id, step } of found) {
      // Walking offline keeps the network label when the position is also lost.
      expect([label, 'network loss'], `${s.id} ${id}`).toContain(step.simulated)
    }
  })
})

describe('NFR-5 instruction frequency while walking', () => {
  it('repeats a walking instruction once more with standard repeats', () => {
    const state = at(classroom, 'walk')
    const reminded = transition(classroom, state, { type: 'remind', stepId: 'walk' })
    expect(reminded.stepId).toBe('walk')
    expect(reminded.utterance.text).toBe('Walk ahead 10 steps, then turn left.')
    expect(reminded.log.at(-1)!.text).toMatch(/^Reminder: /)
  })

  it('never repeats a turn cue or a warning on a timer', () => {
    for (const { s, id, step } of everyStep) {
      if (step.haptic || step.status !== 'guiding') expect(canRemind(step), `${s.id} ${id}`).toBe(false)
    }
  })

  it('ignores a reminder meant for a step the user has left', () => {
    const state = at(classroom, 'finalLeg')
    expect(transition(classroom, state, { type: 'remind', stepId: 'walk' })).toBe(state)
  })
})

describe('NFR-6 help is reachable while walking', () => {
  const walking = everyStep.filter(
    ({ s, step }) => step.status === 'guiding' && s.steps.help && step.simulated !== 'network loss',
  )

  it.each(walking.map(({ s, id }) => [s.id, id]))('%s %s has a Get help button', (scenario, id) => {
    const s = byId(scenario)
    expect(getStep(s, id).choices.map((c) => c.label)).toContain('Get help')
    expect(say(s, at(s, id), 'help').stepId).toBe('help')
  })

  it('also hears "help" where there is no help button', () => {
    expect(say(classroom, at(classroom, 'elevatorMid_0_2'), 'help').stepId).toBe('help')
  })

  it('does not offer help that needs the network while offline', () => {
    const t04 = byId('wrs-t04')
    expect(getStep(t04, 'offlineWalk').choices.map((c) => c.label)).toEqual(['Stop guidance'])
    expect(say(t04, at(t04, 'offlineWalk'), 'help').stepId).toBe('offlineWalk')
  })
})

describe('NFR-12 safety and health-data notice', () => {
  it.each(scenarios.map((s) => s.id))('can be heard from %s without moving', (id) => {
    const state = createSession(byId(id))
    const heard = say(byId(id), state, 'safety notice')
    expect(heard.stepId).toBe(state.stepId)
    expect(heard.utterance.text).toContain(DISCLAIMER)
    expect(heard.utterance.text).toContain('does not claim HIPAA compliance')
  })
})

describe('NFR-13 response-time harness', () => {
  const sample = (ms: number, channel: Sample['channel'] = 'screen'): Sample => ({ category: 'alert', channel, ms })

  it('reports count, median, 95th percentile and maximum for each kind', () => {
    const rows = summarize([...Array.from({ length: 20 }, (_, i) => sample(i + 1)), sample(500, 'speech')])
    expect(rows).toEqual([
      { category: 'alert', channel: 'screen', count: 20, median: 10, p95: 19, max: 20 },
      { category: 'alert', channel: 'speech', count: 1, median: 500, p95: 500, max: 500 },
    ])
  })

  it('reports nothing without measurements', () => {
    expect(summarize([])).toEqual([])
  })
})
