import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildTraceability, evidence, requirementIds } from '../scripts/traceability.ts'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')

describe('traceability table', () => {
  it('is up to date with the app (run "npm run trace" if this fails)', () => {
    expect(read('docs/traceability.md')).toBe(buildTraceability())
  })

  it('has an evidence entry for every requirement', () => {
    expect(Object.keys(evidence).sort()).toEqual([...requirementIds].sort())
  })

  it.each(Object.entries(evidence).flatMap(([id, list]) => list.map(([file, group]) => [id, file, group])))(
    '%s cites a test group that exists: %s, "%s"',
    (_id, file, group) => {
      expect(read(`tests/${file}.test.ts`)).toContain(`describe('${group}'`)
    },
  )
})
