import { getStep, normalize, REPEAT_PHRASES } from './engine.ts'
import type { Scenario, Step } from './types.ts'

const linksFrom = (step: Step) => [
  ...[...step.choices, ...(step.events ?? [])].map((link) => link.to),
  ...(step.save ? [step.save.ok, step.save.failed] : []),
]

/** Returns a description of every broken link or reference in a scenario. */
export function validateScenario(scenario: Scenario, assumptionIds: ReadonlySet<string>): string[] {
  const problems: string[] = []
  if (!scenario.steps[scenario.start]) problems.push(`missing start step "${scenario.start}"`)

  const reached = new Set<string>()
  const queue = [scenario.start]
  while (queue.length) {
    const id = queue.pop()!
    if (!scenario.steps[id] || reached.has(id)) continue
    reached.add(id)
    queue.push(...linksFrom(getStep(scenario, id)))
  }

  for (const id of Object.keys(scenario.steps)) {
    const step = getStep(scenario, id)
    if (!reached.has(id)) problems.push(`step "${id}" cannot be reached`)
    for (const to of linksFrom(step)) {
      if (!scenario.steps[to]) problems.push(`step "${id}" links to missing step "${to}"`)
    }
    if (!step.assumptions.length) problems.push(`step "${id}" lists no assumptions`)
    for (const assumption of step.assumptions) {
      if (!assumptionIds.has(assumption)) problems.push(`step "${id}" cites unknown assumption "${assumption}"`)
    }
    if (!step.choices.length && !step.save) problems.push(`step "${id}" leaves the user with no action`)

    // A spoken phrase must lead to exactly one action.
    const heard = new Set(REPEAT_PHRASES)
    for (const choice of step.choices) {
      for (const phrase of new Set([choice.label, ...(choice.say ?? [])].map(normalize))) {
        if (heard.has(phrase)) problems.push(`step "${id}" uses the phrase "${phrase}" twice`)
        heard.add(phrase)
      }
    }
  }
  return problems
}
