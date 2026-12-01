/* One block for each demonstration test in Phase II WRS section 6.1. T07 is manual. */
import { describe, expect, it } from 'vitest'
import { wrsTests } from '../src/data/scenarios/index.ts'
import { FALL_WAITS } from '../src/data/scenarios/wrsTests.ts'
import { defaultUser } from '../src/data/user.ts'
import { contextFor, createSession, getStep, transition } from '../src/engine/engine.ts'
import type { Scenario, SessionState, UserData } from '../src/engine/types.ts'
import { linksFrom } from '../src/engine/validate.ts'

const test_ = (n: number) => wrsTests[n - 1]
const data = (trips = 0, trackRoutines = false): UserData => ({
  preferences: { ...defaultUser().preferences, trackRoutines },
  trips,
})

const now = (s: Scenario, state: SessionState, d = data()) => getStep(s, state.stepId, contextFor(state, d))

/** Each line is something the user says, or "!" followed by a presenter event. */
function play(s: Scenario, lines: string[], from = createSession(s), d = data()): SessionState {
  return lines.reduce((state, line) => {
    if (!line.startsWith('!')) {
      const next = transition(s, state, { type: 'command', text: line }, d)
      if (next.utterance.text.startsWith("I didn't understand")) throw new Error(`"${line}" at ${state.stepId}`)
      return next
    }
    const index = (now(s, state, d).events ?? []).findIndex((e) => e.label === line.slice(1))
    if (index < 0) throw new Error(`no event "${line}" at ${state.stepId}`)
    return transition(s, state, { type: 'event', index }, d)
  }, from)
}

const at = (s: Scenario, stepId: string): SessionState => ({ ...createSession(s), stepId })
const heard = (state: SessionState) => state.log.filter((e) => e.actor === 'theia').map((e) => e.text).join(' ')
const direction = /\b(walk|turn)\b.*\b(steps|left|right|now|around)\b/i

it('lists T01 to T08 in order, each with the expected result from the WRS', () => {
  expect(wrsTests.map((t) => t.title.slice(0, 3))).toEqual(['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08'])
  for (const t of wrsTests) expect(t.wrsTest?.expected.length).toBeGreaterThan(10)
})

describe('T01 floor 1 to floor 2 with the elevator', () => {
  it('announces the elevator route, shows it, and reaches Room 240', () => {
    const t = test_(1)
    const ready = play(t, ['yes', 'elevator'])
    expect(ready.utterance.text).toContain('uses the elevator from floor 1 to floor 2')
    expect(now(t, ready).map).toMatchObject({ floor: 1 })
    expect(now(t, ready).map?.route?.length).toBeGreaterThan(1)

    const done = play(
      t,
      [
        'start', '!Stevie reaches the elevator', '!Stevie enters the elevator', 'floor 2', '!Stevie reaches floor 2',
        'continue', '!Stevie reaches the hallway', '!Stevie completes the turn', '!Stevie reaches the door of Room 240',
      ],
      ready,
    )
    expect(done.utterance.text).toContain('You have arrived. Room 240')
    expect(heard(done)).toContain('You are on floor 2')
  })

  it('does not preselect elevator or stairs', () => {
    expect(now(test_(1), play(test_(1), ['yes'])).choices[0].primary).toBe(false)
  })
})

describe('T02 injected obstruction', () => {
  const t = test_(2)
  const detected = () => play(t, ['start', '!Inject a detected obstruction'])

  it('warns by voice and vibration', () => {
    expect(detected().utterance).toMatchObject({ haptic: 'obstacle' })
    expect(detected().utterance.text).toContain('Obstacle detected ahead. Stop here.')
  })

  it('never claims every obstacle is detected or that the way is clear', () => {
    expect(detected().utterance.text).toContain('I may not detect every obstacle')
    const everything = Object.keys(t.steps).map((id) => getStep(t, id).speech).join(' ')
    expect(everything).not.toMatch(/all obstacles|path is clear|safe to (walk|continue)/i)
  })

  it.each([
    ['!Camera permission is denied', 'permission is denied'],
    ['!Camera is temporarily unavailable', 'temporarily unavailable'],
  ])('after %s, says the camera cannot warn, and offers no detection (FR-10, NFR-8)', (event, reason) => {
    const off = play(t, [event])
    expect(off.utterance.text).toContain(reason)
    expect(off.utterance.text).toContain('cannot warn you about obstacles')
    const walking = play(t, ['continue without camera'], off)
    expect(walking.utterance.text).toContain('Camera warnings are off')
    expect(now(t, walking).events?.map((e) => e.label)).not.toContain('Inject a detected obstruction')
  })
})

describe('T03 location unavailable', () => {
  const t = test_(3)

  it.each(['walk', 'turn'])('pauses on the %s step and says so, with no direction', (id) => {
    const lost = play(t, ['!Location becomes uncertain'], at(t, id))
    expect(now(t, lost).status).toBe('paused')
    expect(lost.utterance.text).toContain('Guidance is paused')
    expect(lost.utterance.text).not.toMatch(direction)
    expect(lost.utterance.haptic).toBeUndefined()
  })
})

describe('T04 network off with a saved map', () => {
  const t = test_(4)
  const offline = () => play(t, ['start', '!Turn off the internet'])

  it('keeps the route visible and states the limits of positioning', () => {
    expect(now(t, offline()).map?.route?.length).toBeGreaterThan(1)
    expect(offline().utterance.text).toContain('a saved map alone cannot tell me where you are')
    expect(offline().utterance.text).toContain('Help messages cannot be sent while offline')
  })

  it('pauses if location is lost offline, and offers no help that needs the network', () => {
    const lost = play(t, ['continue', '!Location becomes uncertain'], offline())
    expect(lost.utterance.text).toContain('The saved map cannot tell me your position')
    expect(lost.utterance.text).not.toMatch(direction)
    expect(now(t, lost).choices.map((c) => c.label)).toEqual(['Stop guidance'])
  })

  it('does not start without a saved map', () => {
    const state = play(t, ['!Network is off and no map is saved'])
    expect(state.utterance.text).toContain('I cannot start guidance')
    expect(now(t, state).choices.map((c) => c.label)).toEqual(['Cancel'])
  })
})

describe('T05 simulated fall, then cancel', () => {
  const t = test_(5)
  const fall = (wait: string) => play(t, [wait, '!Simulate a possible fall'])
  /** Steps that mean a request has left the phone. */
  const outbound = /^(autoRequest|helpCalling|helpConnected|helpFailed)/

  it.each(FALL_WAITS)('waits %i seconds, as chosen, before any request', (seconds) => {
    expect(now(t, fall(`${seconds} seconds`)).timeout).toEqual({ seconds, to: 'autoRequest' })
  })

  it('has no countdown when the user chose never send', () => {
    const state = fall('never send')
    expect(now(t, state).timeout).toBeUndefined()
    expect(linksFrom(now(t, state))).not.toContain('autoRequest')
  })

  it('sends nothing after I am OK, even if the old timer fires late', () => {
    const waiting = fall('15 seconds')
    const safe = play(t, ["I'm OK"], waiting)
    expect(safe.utterance.text).toContain('No request was sent')
    const late = transition(t, safe, { type: 'timeout', stepId: waiting.stepId }, data())
    expect(late).toBe(safe)
    expect(now(t, safe).timeout).toBeUndefined()
    const visited = [safe.stepId, ...linksFrom(now(t, safe))]
    expect(visited.filter((id) => outbound.test(id))).toEqual([])
  })

  it('repeat and unknown words neither cancel nor send', () => {
    const waiting = fall('15 seconds')
    for (const text of ['repeat', 'banana']) {
      expect(transition(t, waiting, { type: 'command', text }, data()).stepId).toBe(waiting.stepId)
    }
  })

  it('with no answer, asks only the chosen contact, without location', () => {
    const waiting = fall('15 seconds')
    const sent = transition(t, waiting, { type: 'timeout', stepId: waiting.stepId }, data())
    expect(sent.stepId).toBe('autoRequest')
    expect(sent.utterance.text).toContain('Connecting to Jordan')
    expect(sent.utterance.text).toContain('You are not connected yet')
    expect(sent.utterance.text).toContain('does not include your location')
    expect(heard(sent)).not.toMatch(/emergency services|911/i)
  })

  it('ignores a timer that belongs to another step', () => {
    const waiting = fall('30 seconds')
    expect(transition(t, waiting, { type: 'timeout', stepId: 'fall_15' }, data())).toBe(waiting)
  })
})

describe('T06 help with no network', () => {
  const t = test_(6)
  const claimsDelivery = /you are connected|was sent|has been sent|received your request|delivered/i

  it('says the request could not be sent, and never claims delivery', () => {
    const state = play(t, ['help', 'jordan', 'confirm', 'try again'])
    expect(state.utterance.text).toContain('could not send')
    expect(state.utterance.text).toContain('No one has received it')
    expect(heard(state)).not.toMatch(claimsDelivery)
  })

  it('no offline step claims delivery or reaches a connected step directly', () => {
    for (const id of Object.keys(t.steps).filter((key) => /^(off|backOnline)/.test(key))) {
      const step = getStep(t, id)
      expect(step.speech, id).not.toMatch(claimsDelivery)
      expect(linksFrom(step).filter((to) => /^help(Calling|Connected)/.test(to)), id).toEqual([])
    }
  })

  it('does not send anything by itself when the network returns', () => {
    const back = play(t, ['help', 'desk', 'confirm', '!Network returns'])
    expect(back.utterance.text).toContain('I have not sent anything')
    expect(play(t, ['request help'], back).stepId).toBe('helpConfirmDesk')
  })

  it('reports a failure when the network drops while connecting', () => {
    const state = play(t, ['!Network is on when you ask', 'jordan', 'confirm', '!Network drops while connecting'])
    expect(state.utterance.text).toContain('your request failed')
    expect(state.utterance.text).toContain('I cannot confirm that anyone received it')
  })
})

describe('T08 routine tracking', () => {
  const t = test_(8)

  it('starts with tracking off and no history', () => {
    expect(createSession(t, 1, data()).utterance.text).toBe('Routine tracking is off. You have 0 saved trips.')
  })

  it('turns tracking on by saving the preference, and reports it only after the server answers', () => {
    const saving = play(t, ['turn tracking on'])
    expect(now(t, saving).request?.kind).toBe('savePreferences')
    expect(saving.draft?.trackRoutines).toBe(true)
    const on = transition(t, saving, { type: 'requestResult', outcome: 'ok' }, data(0, true))
    expect(on.utterance.text).toContain('Routine tracking is on')
    expect(on.draft).toBeNull()
  })

  it.each([
    ['ok', 'This trip was saved to your history', 1],
    ['skipped', 'Routine tracking is off, so this trip was not saved', 0],
    ['failed', 'could not confirm whether this trip was saved', 0],
  ] as const)('after a trip, "%s" is reported truthfully', (outcome, words, count) => {
    const recording = play(t, ['!Stevie reaches the door of Room 40'], at(t, 'trip'))
    expect(now(t, recording).request).toMatchObject({ kind: 'recordTrip', destination: 'Room 40' })
    const result = transition(t, recording, { type: 'requestResult', outcome }, data(count))
    expect(result.utterance.text).toContain(words)
  })

  it('asks before deleting history', () => {
    const asked = play(t, ['delete history'], createSession(t, 1, data(2)), data(2))
    expect(asked.utterance.text).toContain('This removes every saved trip. You have 2 saved trips.')
    expect(now(t, asked, data(2)).request).toBeUndefined()
    expect(now(t, play(t, ['delete'], asked, data(2)), data(2)).request?.kind).toBe('deleteTrips')
  })
})
