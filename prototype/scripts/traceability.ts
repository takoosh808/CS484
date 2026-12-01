/*
  Writes docs/traceability.md. Which scenarios show a requirement comes from the app's own
  scenario data, and each requirement's status comes from docs/requirements-coverage.md.
  Run with: npm run trace
*/
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { scenarios } from '../src/data/scenarios/index.ts'
import { getStep } from '../src/engine/engine.ts'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')

export const requirementIds = [
  ...Array.from({ length: 15 }, (_, i) => `FR-${i + 1}`),
  ...Array.from({ length: 13 }, (_, i) => `NFR-${i + 1}`),
]

/** The forward mapping in Phase II WRS version 2.0, section 5.1. Objectives are from section 3.1.3.2. */
const goals = [
  {
    problem: 'P1 limited indoor positioning',
    goal: 'G1',
    name: 'reliable indoor navigation',
    objectives: ['FO-1'],
    baseline: ['FR-1', 'FR-2', 'FR-3', 'FR-4'],
    extension: ['FR-9'],
    validation: 'T01, T03',
  },
  {
    problem: 'P2 multiple floors',
    goal: 'G2',
    name: 'safe multi-floor and dynamic navigation',
    objectives: ['FO-1'],
    baseline: ['FR-3', 'FR-5', 'FR-6'],
    extension: ['FR-10'],
    validation: 'T01, T02',
  },
  {
    problem: 'P3 unreliable network',
    goal: 'G3',
    name: 'offline navigation',
    objectives: ['FO-2', 'NFO-2'],
    baseline: ['NFR-4', 'NFR-6'],
    extension: ['FR-11'],
    validation: 'T04',
  },
  {
    problem: 'P4 inaccessible interface',
    goal: 'G4',
    name: 'accessible interface',
    objectives: ['NFO-1'],
    baseline: ['FR-1', 'FR-4', 'NFR-1', 'NFR-2', 'NFR-3', 'NFR-5'],
    extension: ['NFR-8'],
    validation: 'T07',
  },
  {
    problem: 'P5 independence and emergency concerns',
    goal: 'G5',
    name: 'independence and support',
    objectives: ['FO-2'],
    baseline: ['FR-7', 'FR-8'],
    extension: ['FR-12', 'FR-13', 'FR-14'],
    validation: 'T05, T06, T08',
  },
]

const range = (prefix: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${prefix}-${from + i}`)

/** The backward mapping in section 5.2, which gives goals for groups of requirements. */
const backward: [ids: string[], goals: string][] = [
  [range('FR', 1, 4), 'G1; G4'],
  [range('FR', 5, 6), 'G2'],
  [range('FR', 7, 8), 'G5'],
  [range('FR', 9, 11), 'G1–G3'],
  [range('FR', 12, 15), 'G5; feasibility'],
  [range('NFR', 1, 6), 'G3–G4; G5'],
  [range('NFR', 7, 12), 'G1–G5'],
  [['NFR-13'], 'G1–G5 (quality evidence)'],
]

/** Operations from the requirement tables in section 3.2.3. */
const operations: Record<string, string> = {
  ...Object.fromEntries(range('FR', 1, 15).map((id, i) => [id, `OP-${String(i + 1).padStart(2, '0')}`])),
  'NFR-1': 'OP-16',
  'NFR-2': 'OP-17',
  'NFR-3': 'OP-04',
  'NFR-4': 'OP-11',
  'NFR-5': 'OP-18',
  'NFR-6': 'OP-19',
  'NFR-7': 'OP-09',
  'NFR-8': 'OP-10',
  'NFR-9': 'OP-14, OP-20',
  'NFR-10': 'OP-13',
  'NFR-11': 'OP-12, OP-15',
  'NFR-12': 'OP-21',
  'NFR-13': 'OP-22',
}

type Evidence = [file: string, group: string]
const slide1: Evidence = ['classroom', 'classroom trip (Phase I scenario 1)']
const lostLocation: Evidence = ['classroom', 'lost location, on every walking and riding step']
const geometry: Evidence = ['classroom', 'directions agree with the floor plan']
const floors: Evidence = ['classroom', 'floors']
const hallway: Evidence = ['scenarios', 'blocked hallway (Phase I scenario 2)']
const visitor: Evidence = ['scenarios', 'lost visitor and help requests (Phase I scenario 3)']
const settingsTests: Evidence = ['scenarios', 'guidance settings (Phase I scenario 4)']
const wrs = (group: string): Evidence => ['wrs', group]
const cover = (group: string): Evidence => ['coverage', group]
const v2 = (group: string): Evidence => ['wrs-v2', group]
const saved = v2('saved places (WRS screens S2 and S4)')
const allowed = v2('only allowed support contacts are offered or contacted')
const setup = v2('getting started')
const t01 = wrs('T01 floor 1 to floor 2 with the elevator')
const t02 = wrs('T02 injected obstruction')
const t03 = wrs('T03 location unavailable')
const t04 = wrs('T04 network off with a saved map')
const t05 = wrs('T05 simulated fall, then cancel')
const t06 = wrs('T06 help with no network')
const t08 = wrs('T08 routine tracking')

/** The automated test groups that exercise each requirement. */
export const evidence: Record<string, Evidence[]> = {
  'FR-1': [slide1, ['voice', 'voice commands'], v2('hands-free listening acts only on commands'), saved],
  'FR-2': [slide1, ['classroom', 'classroom what-if cases'], v2('starting position (WRS screen S1)')],
  'FR-3': [floors, hallway],
  'FR-4': [slide1, geometry],
  'FR-5': [hallway, t02],
  'FR-6': [cover('FR-6 saved floor-route preference'), floors, t01],
  'FR-7': [visitor, t05, allowed],
  'FR-8': [cover('FR-8 routine history, schedule and suggestions'), ['server', 'imported schedule (WRS FR-8)'], v2('timed routine suggestion (OP-08)')],
  'FR-9': [lostLocation, t03, v2('lost position names the last known point without guiding back')],
  'FR-10': [cover('FR-10 motion sensing'), t02, ['voice', 'real sensor status']],
  'FR-11': [t04],
  'FR-12': [visitor, t06],
  'FR-13': [t05],
  'FR-14': [['server', 'routine history (WRS FR-14 and test T08)'], t08],
  'FR-15': [cover('FR-15 simulated events are labeled on the phone')],
  'NFR-1': [],
  'NFR-2': [],
  'NFR-3': [slide1, geometry, v2('vibration for turns leaves out only a bare turn')],
  'NFR-4': [t04],
  'NFR-5': [settingsTests, cover('NFR-5 instruction frequency while walking'), setup],
  'NFR-6': [cover('NFR-6 help is reachable while walking')],
  'NFR-7': [lostLocation, t03],
  'NFR-8': [t02, cover('FR-10 motion sensing')],
  'NFR-9': [['server', 'test user API'], ['server', 'routine history (WRS FR-14 and test T08)'], visitor, setup],
  'NFR-10': [t05],
  'NFR-11': [visitor, t06],
  'NFR-12': [cover('NFR-12 safety and health-data notice'), setup],
  'NFR-13': [cover('NFR-13 response-time harness')],
}

/** Checks that are not automated tests in this repository. */
const otherEvidence: Record<string, string> = {
  'NFR-1': '[Accessibility review](accessibility-review.md)',
  'NFR-2': '[T07 screen reader check](T07-screen-reader-check.md) (manual); [accessibility review](accessibility-review.md)',
  'NFR-4': '[Accessibility review](accessibility-review.md), offline trip',
  'NFR-13': '[Measured results](NFR-13-latency.md)',
}

function coverageRows() {
  const rows = new Map<string, { name: string; status: string }>()
  for (const line of read('docs/requirements-coverage.md').split('\n')) {
    const cells = line.split('|').map((c) => c.trim())
    if (/^N?FR-\d+$/.test(cells[1] ?? '')) rows.set(cells[1], { name: cells[2], status: cells[3] })
  }
  return rows
}

function scenariosShowing(id: string) {
  return scenarios
    .filter((s) => Object.keys(s.steps).some((key) => getStep(s, key).requirements.includes(id)))
    .map((s) => (s.wrsTest ? s.title.slice(0, 3) : s.title.replace(/^\d\. /, '')))
}

const goalsFor = (id: string) => goals.filter((g) => g.baseline.includes(id) || g.extension.includes(id))

export function buildTraceability(): string {
  const rows = coverageRows()
  const unique = (values: string[]) => [...new Set(values)].join(', ')
  const out: string[] = []
  const add = (...lines: string[]) => out.push(...lines)

  add(
    '# Traceability',
    '',
    '> Generated by `npm run trace`. Do not edit by hand.',
    '',
    'Based on version 2.0 of the Phase II WRS.',
    '',
    '## Forward: problem to requirement',
    '',
    'From WRS section 5.1.',
    '',
    '| Problem | Goal | Objectives | Phase I baseline | Phase II extension | Validation |',
    '|---------|------|------------|------------------|--------------------|------------|',
  )
  for (const g of goals) {
    add(
      `| ${g.problem} | ${g.goal} ${g.name} | ${g.objectives.join(', ')} | ${g.baseline.join(', ')} | ${g.extension.join(', ')} | ${g.validation} |`,
    )
  }

  add(
    '',
    '## Backward: requirement to problem, scenario, and test',
    '',
    '**Goal (5.1)** and **Problem** come from the forward table. **Goal group (5.2)** is the broader backward mapping. Operations (OP) come from WRS section 3.2.3.',
    'Status is copied from the [requirement coverage table](requirements-coverage.md). **Built**, **Simulated**, and **Differs** are explained there.',
    '',
    '| ID | Requirement | Goal (5.1) | Goal group (5.2) | Problem | Operation | Shown in | Evidence | Status |',
    '|----|-------------|------------|------------------|---------|-----------|----------|----------|--------|',
  )
  for (const id of requirementIds) {
    const row = rows.get(id)
    if (!row) throw new Error(`${id} is missing from the coverage table`)
    const group = backward.find(([ids]) => ids.includes(id))
    if (!group) throw new Error(`${id} is missing from the backward mapping`)
    const mine = goalsFor(id)
    const tests = evidence[id].map(([file, name]) => `\`${file}.test.ts\`: ${name}`)
    if (otherEvidence[id]) tests.push(otherEvidence[id])
    const shown = scenariosShowing(id)
    add(
      `| ${id} | ${row.name} | ${unique(mine.map((g) => g.goal)) || 'Not listed'} | ${group[1]} | ${unique(mine.map((g) => g.problem.split(' ')[0])) || 'Not listed'} | ${operations[id]} | ${shown.join(', ') || 'Whole app'} | ${tests.join('<br>')} | ${row.status} |`,
    )
  }

  add('', '## Scenario to requirement', '', '| Scenario | Requirements its screens cite |', '|----------|-------------------------------|')
  for (const s of scenarios) {
    const cited = new Set(Object.keys(s.steps).flatMap((key) => getStep(s, key).requirements))
    add(`| ${s.title} | ${requirementIds.filter((id) => cited.has(id)).join(', ')} |`)
  }

  const broad = requirementIds.filter((id) => goalsFor(id).length === 0)
  add(
    '',
    '## Gaps found by this table',
    '',
    `- **Only a broad goal:** ${broad.join(', ')} are not in the section 5.1 table. Section 5.2 links them only to groups of goals, so no single problem can be traced to each one.`,
    '- **The two mappings differ:** for example, section 5.1 links FR-3 to G1 and G2, but section 5.2 puts it under G1 and G4.',
    '- **No requirement yet** for behavior the app has: repeat and stop, approving a new route around a blockage, choosing a floor in the elevator or on the landing, saying a voice command twice, saved places (only in the screen table, section 4.1.1), and the real sensor panel.',
    '- "Shown in" means a screen cites the requirement. It does not prove the requirement is met.',
    '',
  )
  return out.join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const target = fileURLToPath(new URL('../docs/traceability.md', import.meta.url))
  writeFileSync(target, buildTraceability())
  console.log('wrote docs/traceability.md')
}
