import { describe, expect, it } from 'vitest'
import { assumptionById, assumptions } from '../src/data/assumptions.ts'
import { sampleFlow, scenarios } from '../src/data/scenarios.ts'
import { createSession, transition } from '../src/engine/engine.ts'
import type { Action, SessionState } from '../src/engine/types.ts'
import { validateScenario } from '../src/engine/validate.ts'

const run = (...actions: Action[]): SessionState =>
  actions.reduce((state, action) => transition(sampleFlow, state, action), createSession(sampleFlow))

const toGuiding: Action[] = [
  { type: 'command', text: 'start' },
  { type: 'command', text: 'Yes!' },
]

describe('scenario data', () => {
  it.each(scenarios)('$id has no broken links or missing assumptions', (scenario) => {
    expect(validateScenario(scenario, new Set(assumptionById.keys()))).toEqual([])
  })

  it('uses each assumption id once', () => {
    expect(assumptionById.size).toBe(assumptions.length)
  })
})

describe('engine', () => {
  it('steps through the sample flow to arrival', () => {
    const state = run(...toGuiding, { type: 'event', index: 0 })
    expect(state.stepId).toBe('arrived')
    expect(state.utterance.haptic).toBe('arrived')
  })

  it('starts again from the first step with a new session', () => {
    const state = createSession(sampleFlow, 9)
    expect(state.stepId).toBe(sampleFlow.start)
    expect(state.log).toHaveLength(1)
    expect(state.utterance.id).toBe(9)
  })

  it('repeats the current instruction without moving', () => {
    const before = run(...toGuiding)
    const after = transition(sampleFlow, before, { type: 'command', text: 'repeat' })
    expect(after.stepId).toBe('guiding')
    expect(after.utterance).toEqual({ ...before.utterance, id: before.utterance.id + 1 })
  })

  it('does not move or vibrate on an unknown command', () => {
    const state = run(...toGuiding, { type: 'command', text: 'dance' })
    expect(state.stepId).toBe('guiding')
    expect(state.utterance.haptic).toBeUndefined()
    expect(state.utterance.text).toContain('Stop guidance')
  })

  it('replays the original instruction after an unknown command', () => {
    const state = run(...toGuiding, { type: 'command', text: 'dance' }, { type: 'repeat' })
    expect(state.utterance.text).toBe(sampleFlow.steps.guiding.speech)
    expect(state.utterance.haptic).toBe('left')
  })

  it('gives no turn instruction or direction vibration while location is uncertain', () => {
    const state = run(...toGuiding, { type: 'event', index: 1 })
    expect(state.stepId).toBe('uncertain')
    expect(state.utterance.haptic).toBeUndefined()
    expect(state.utterance.text).not.toMatch(/turn|walk/i)
  })

  it('ignores choices and events that do not exist on the step', () => {
    const start = createSession(sampleFlow)
    expect(transition(sampleFlow, start, { type: 'event', index: 0 })).toBe(start)
    expect(transition(sampleFlow, start, { type: 'choose', index: 7 })).toBe(start)
  })
})
