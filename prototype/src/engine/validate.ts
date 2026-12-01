import { NOTICE_PHRASES } from '../data/safety.ts'
import { defaultContext, getStep, normalize, REPEAT_PHRASES, SENSOR_PHRASES } from './engine.ts'
import type { Scenario, Step } from './types.ts'

/** Some steps offer different choices once there is saved data, so links are read both ways. */
const withData = () => ({
  ...defaultContext(),
  trips: 2,
  schedule: 3,
  suggestion: { destination: 'Room 40', reason: 'it is next' },
  places: ['Room 40', 'Room 140', 'Room 240'],
})

/** Every step that a step can lead to. */
export const linksFrom = (step: Step): string[] => [
  ...[...step.choices, ...(step.events ?? [])].map((link) => link.to),
  ...(step.request
    ? [step.request.ok, step.request.failed, ...(step.request.skipped ? [step.request.skipped] : [])]
    : []),
  ...(step.timeout ? [step.timeout.to] : []),
]

export function reachableSteps(scenario: Scenario): Set<string> {
  const reached = new Set<string>()
  const queue = [scenario.start]
  while (queue.length) {
    const id = queue.pop()!
    if (!scenario.steps[id] || reached.has(id)) continue
    reached.add(id)
    queue.push(...linksFrom(getStep(scenario, id)), ...linksFrom(getStep(scenario, id, withData())))
  }
  return reached
}

/** Drops the steps of a shared flow that a particular scenario never uses. */
export function onlyReachable(scenario: Scenario): Scenario {
  const reached = reachableSteps(scenario)
  return { ...scenario, steps: Object.fromEntries(Object.entries(scenario.steps).filter(([id]) => reached.has(id))) }
}

/** Returns a description of every broken link or reference in a scenario. */
export function validateScenario(scenario: Scenario, assumptionIds: ReadonlySet<string>): string[] {
  const problems: string[] = []
  if (!scenario.steps[scenario.start]) problems.push(`missing start step "${scenario.start}"`)
  const reached = reachableSteps(scenario)

  for (const id of Object.keys(scenario.steps)) {
    const step = getStep(scenario, id)
    if (!reached.has(id)) problems.push(`step "${id}" cannot be reached`)
    for (const to of new Set([...linksFrom(step), ...linksFrom(getStep(scenario, id, withData()))])) {
      if (!scenario.steps[to]) problems.push(`step "${id}" links to missing step "${to}"`)
    }
    if (!step.assumptions.length) problems.push(`step "${id}" lists no assumptions`)
    for (const assumption of step.assumptions) {
      if (!assumptionIds.has(assumption)) problems.push(`step "${id}" cites unknown assumption "${assumption}"`)
    }
    if (!step.choices.length && !step.request) problems.push(`step "${id}" leaves the user with no action`)

    // A spoken phrase must lead to exactly one action.
    const heard = new Set([...REPEAT_PHRASES, ...SENSOR_PHRASES, ...NOTICE_PHRASES])
    for (const choice of step.choices) {
      for (const phrase of new Set([choice.label, ...(choice.say ?? [])].map(normalize))) {
        if (heard.has(phrase)) problems.push(`step "${id}" uses the phrase "${phrase}" twice`)
        heard.add(phrase)
      }
    }
  }
  return problems
}
