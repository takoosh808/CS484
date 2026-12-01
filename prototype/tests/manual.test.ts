/* In the user manual, bold marks a label from the app. These tests keep the two in step. */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { haptics } from '../src/data/haptics.ts'
import { DISCLAIMER, NOTICE_PHRASES } from '../src/data/safety.ts'
import { scenarios } from '../src/data/scenarios/index.ts'
import { getStep, SENSOR_PHRASES } from '../src/engine/engine.ts'
import type { StepContext } from '../src/engine/types.ts'
import { defaultUser } from '../src/data/user.ts'
import { PAUSE_PHRASES } from '../src/voice.ts'

const manual = readFileSync(new URL('../docs/user-manual.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n')

/** Choice and event labels, including those that appear only with other saved settings. */
function appLabels() {
  const prefs = defaultUser().preferences
  const contexts: (StepContext | undefined)[] = [undefined]
  for (const patch of [{ trackRoutines: true, repetition: 'fewer' as const, floorRoute: 'elevator' as const }]) {
    const saved = { ...prefs, ...patch }
    contexts.push({ saved, draft: saved, trips: 2, schedule: 3, suggestion: { destination: 'Room 40', reason: 'x' }, places: ['Room 40'] })
  }
  return scenarios.flatMap((s) =>
    Object.keys(s.steps).flatMap((id) =>
      contexts.flatMap((context) => {
        const step = getStep(s, id, context)
        return [...step.choices.map((c) => c.label), ...(step.events ?? []).map((e) => e.label)]
      }),
    ),
  )
}

/** Fixed words in the app's own screens and panels. */
function interfaceSource() {
  const root = fileURLToPath(new URL('../src', import.meta.url))
  const walk = (folder: string): string[] =>
    readdirSync(folder).flatMap((name) => {
      const path = join(folder, name)
      return statSync(path).isDirectory() ? walk(path) : path.endsWith('.tsx') ? [readFileSync(path, 'utf8')] : []
    })
  return walk(root).join('\n').replaceAll('’', "'")
}

/** Bold used for emphasis in the manual, not as the name of something on screen. */
const emphasis = new Set([
  "THEIA's own voice starts off.",
  'Without a screen reader:',
  'With a screen reader:',
  'exactly a command',
  'Use headphones.',
  'last known point',
  'does not guide you back to it',
  'Do not use it to find your way or to get help in a real emergency.',
  'Say it twice:',
  'at',
  'not',
  'In the elevator, press the floor button yourself.',
  'It never means the way is clear.',
  'Not',
  'without your location',
  'A saved map alone cannot tell where you are.',
  'off',
  'Open safety question:',
  'Yes, past it:',
  'I am not sure:',
  'Confirm request:',
  'Confirm + share:',
  'Change contact:',
  'Cancel:',
])

describe('user manual', () => {
  const labels = new Set([...appLabels(), ...scenarios.map((s) => s.title), ...NOTICE_PHRASES, ...SENSOR_PHRASES, ...PAUSE_PHRASES])
  const source = interfaceSource()
  const bold = [...new Set([...manual.matchAll(/\*\*([^*\n]+)\*\*/g)].map((m) => m[1]))]

  it('names only labels that exist in the app', () => {
    const unknown = bold.filter((term) => !emphasis.has(term) && !labels.has(term) && !source.includes(term))
    expect(unknown).toEqual([])
  })

  it('has emphasis entries only for bold text it still uses', () => {
    expect([...emphasis].filter((term) => !bold.includes(term))).toEqual([])
  })

  it('quotes the safety disclaimer exactly', () => {
    expect(manual).toContain(DISCLAIMER)
  })

  it('has a table row for every vibration pattern', () => {
    // The manual words two meanings more simply than the WRS table does.
    const wording = { arrived: 'Arrived', floor: 'Close to the elevator or stairs' } as Record<string, string>
    for (const [id, { pattern, meaning }] of Object.entries(haptics)) {
      expect(manual).toContain(`| ${pattern} | ${wording[id] ?? meaning} |`)
    }
  })
})
