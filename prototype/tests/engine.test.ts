import { describe, expect, it } from 'vitest'
import { assumptionById, assumptions } from '../src/data/assumptions.ts'
import { scenarios } from '../src/data/scenarios/index.ts'
import { createSession, getStep, transition } from '../src/engine/engine.ts'
import type { Scenario, Step } from '../src/engine/types.ts'
import { validateScenario } from '../src/engine/validate.ts'

const tiny: Scenario = {
  id: 'tiny',
  title: 'Tiny',
  asIs: { user: 'u', goal: 'g', story: [] },
  start: 'a',
  steps: {
    a: {
      status: 'ready',
      title: 'A',
      speech: 'This is A.',
      haptic: 'left',
      choices: [{ label: 'Go on', to: 'b', say: ['next'] }],
      events: [{ label: 'Something happens', to: 'b' }],
      assumptions: ['SIM-1'],
      requirements: [],
    },
    b: {
      status: 'arrived',
      title: 'B',
      speech: 'This is B.',
      choices: [{ label: 'Back', to: 'a' }],
      assumptions: ['SIM-1'],
      requirements: [],
    },
  },
}

const ids = new Set(assumptionById.keys())

describe('scenario data', () => {
  it.each(scenarios)('$id has no broken links, unclear commands or missing assumptions', (scenario) => {
    expect(validateScenario(scenario, ids)).toEqual([])
  })

  it('uses each assumption id once, and every assumption is shown by some step', () => {
    expect(assumptionById.size).toBe(assumptions.length)
    const used = new Set(
      scenarios.flatMap((s) => Object.keys(s.steps).flatMap((id) => getStep(s, id).assumptions)),
    )
    expect(assumptions.filter((a) => !used.has(a.id)).map((a) => a.id)).toEqual([])
  })

  it('reports a phrase that could mean two things', () => {
    const broken = structuredClone(tiny)
    ;(broken.steps.a as Step).choices.push({ label: 'Other', to: 'b', say: ['Next!'] })
    expect(validateScenario(broken, ids)).toContain('step "a" uses the phrase "next" twice')
  })
})

describe('engine', () => {
  const start = () => createSession(tiny)

  it('follows a button, a spoken command or an event', () => {
    for (const action of [
      { type: 'choose', index: 0 },
      { type: 'command', text: ' NEXT. ' },
      { type: 'event', index: 0 },
    ] as const) {
      expect(transition(tiny, start(), action).stepId).toBe('b')
    }
  })

  it('starts again with a new session', () => {
    const state = createSession(tiny, 9)
    expect(state.stepId).toBe('a')
    expect(state.log).toHaveLength(1)
    expect(state.utterance.id).toBe(9)
  })

  it('repeats the current instruction without moving', () => {
    const after = transition(tiny, start(), { type: 'command', text: 'repeat' })
    expect(after.stepId).toBe('a')
    expect(after.utterance).toEqual({ id: 2, text: 'This is A.', haptic: 'left' })
  })

  it('does not move or vibrate on an unknown command, and can still repeat', () => {
    const unknown = transition(tiny, start(), { type: 'command', text: 'dance' })
    expect(unknown.stepId).toBe('a')
    expect(unknown.utterance.haptic).toBeUndefined()
    expect(unknown.utterance.text).toContain('Go on')
    expect(transition(tiny, unknown, { type: 'repeat' }).utterance.haptic).toBe('left')
  })

  it('ignores choices and events that do not exist on the step', () => {
    const state = start()
    expect(transition(tiny, state, { type: 'event', index: 4 })).toBe(state)
    expect(transition(tiny, state, { type: 'choose', index: 7 })).toBe(state)
  })
})
