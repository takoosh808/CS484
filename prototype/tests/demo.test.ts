/* Runs every Press and Event in docs/demo-script.md and checks the heading it promises. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { scenarios } from '../src/data/scenarios/index.ts'
import { defaultUser } from '../src/data/user.ts'
import { contextFor, createSession, getStep, transition } from '../src/engine/engine.ts'
import type { Scenario, SessionState, UserData } from '../src/engine/types.ts'

const script = readFileSync(new URL('../docs/demo-script.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n')

const rows = script
  .split('\n')
  .map((line, number) => ({ line: number + 1, cells: line.split('|').map((c) => c.trim()) }))
  .map(({ line, cells }) => ({ line, action: /^(Scenario|Press|Event): (.+)$/.exec(cells[1] ?? ''), screen: cells[2] }))
  .filter((row) => row.action)

function play() {
  let data: UserData = { preferences: defaultUser().preferences, trips: 0 }
  let scenario: Scenario | undefined
  let state: SessionState | undefined
  const step = () => getStep(scenario!, state!.stepId, contextFor(state!, data))

  /** Stands in for the server: saves succeed, and trips are recorded only while tracking is on. */
  function answerRequests() {
    for (let request = step().request; request; request = step().request) {
      let outcome: 'ok' | 'skipped' = 'ok'
      if (request.kind === 'savePreferences') data = { ...data, preferences: state!.draft! }
      else if (request.kind === 'recordTrip') {
        if (data.preferences.trackRoutines) data = { ...data, trips: data.trips + 1 }
        else outcome = 'skipped'
      } else throw new Error(`the demo does not expect a ${request.kind} request`)
      state = transition(scenario!, state!, { type: 'requestResult', outcome }, data)
    }
  }

  const seen: { line: number; expected: string; actual: string; trips: number }[] = []
  for (const { line, action, screen } of rows) {
    const [, kind, name] = action!
    if (kind === 'Scenario') {
      scenario = scenarios.find((s) => s.title === name)
      if (!scenario) throw new Error(`line ${line}: no scenario "${name}"`)
      state = createSession(scenario, 1, data)
    } else if (kind === 'Press' && name === 'Repeat') {
      state = transition(scenario!, state!, { type: 'repeat' }, data)
    } else {
      const list = kind === 'Press' ? step().choices : (step().events ?? [])
      const index = list.findIndex((item) => item.label === name)
      if (index < 0) throw new Error(`line ${line}: no ${kind} "${name}" on "${step().title}"`)
      state = transition(scenario!, state!, { type: kind === 'Press' ? 'choose' : 'event', index }, data)
      answerRequests()
    }
    seen.push({ line, expected: screen, actual: step().title, trips: data.trips })
  }
  return seen
}

describe('demo script', () => {
  it('shows all four slide scenarios and both WRS tests it promises', () => {
    const shown = rows.filter((r) => r.action![1] === 'Scenario').map((r) => r.action![2])
    const slides = scenarios.filter((s) => s.asIs).map((s) => s.title)
    const tests = scenarios.filter((s) => /^T0[58]/.test(s.title)).map((s) => s.title)
    expect(shown).toEqual([...slides, ...tests])
  })

  it('can be followed exactly, with every heading as written', () => {
    const wrong = play().filter((r) => r.expected !== '-' && r.expected !== r.actual)
    expect(wrong).toEqual([])
  })

  it('ends the routine tracking test with exactly one saved trip', () => {
    expect(play().at(-1)!.trips).toBe(1)
  })
})
