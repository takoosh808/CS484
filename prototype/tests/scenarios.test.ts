import { describe, expect, it } from 'vitest'
import { detour, places, rooms } from '../src/data/building.ts'
import { blockedHallway } from '../src/data/scenarios/blockedHallway.ts'
import { lostVisitor } from '../src/data/scenarios/lostVisitor.ts'
import { settings } from '../src/data/scenarios/settings.ts'
import { defaultUser, type Preferences } from '../src/data/user.ts'
import { contextFor, createSession, getStep, transition } from '../src/engine/engine.ts'
import type { Point, Scenario, SessionState } from '../src/engine/types.ts'
import { invalidFields } from '../server/store.ts'

const saved = defaultUser().preferences
const data = (preferences: Preferences) => ({ preferences, trips: 0 })

/** Each line is something the user says, or "!" followed by a presenter event. */
function play(scenario: Scenario, lines: string[], from = createSession(scenario), prefs = saved): SessionState {
  return lines.reduce((state, line) => {
    if (!line.startsWith('!')) {
      const next = transition(scenario, state, { type: 'command', text: line }, data(prefs))
      if (next.utterance.text.startsWith("I didn't understand")) throw new Error(`"${line}" at ${state.stepId}`)
      return next
    }
    const events = getStep(scenario, state.stepId, contextFor(state, data(prefs))).events ?? []
    const index = events.findIndex((event) => event.label === line.slice(1))
    if (index < 0) throw new Error(`no event "${line}" at ${state.stepId}`)
    return transition(scenario, state, { type: 'event', index }, data(prefs))
  }, from)
}

const now = (scenario: Scenario, state: SessionState, prefs = saved) =>
  getStep(scenario, state.stepId, contextFor(state, data(prefs)))
const labels = (scenario: Scenario, state: SessionState) => now(scenario, state).choices.map((c) => c.label)

const direction = /\b(walk|turn)\b.*\b(steps|left|right|now|around|corner|hallway)\b/i

const known = '!THEIA learns of a blockage; another route is known'
const unknownRoute = '!THEIA learns of a blockage; no other route is known'
const detourToEnd = [
  '!Student reaches the corner',
  '!Student reaches the end of the hallway',
  '!Student reaches the next corner',
  '!Student reaches the main hallway',
  '!Student reaches the door of Room 40',
]

describe('blocked hallway (Phase I scenario 2)', () => {
  const blocked = () => play(blockedHallway, ['start', known])

  it('tells the student to stop, with the obstacle vibration', () => {
    expect(blocked().utterance.text).toMatch(/^The hallway ahead is blocked\. Stop here\./)
    expect(blocked().utterance.haptic).toBe('obstacle')
  })

  it('replaces the route only after the student accepts it', () => {
    expect(blocked().stepId).toBe('blocked')
    const accepted = play(blockedHallway, ['use that route'], blocked())
    expect(accepted.utterance.text).toContain('Turn around')
    expect(play(blockedHallway, detourToEnd, accepted).stepId).toBe('arrived')
  })

  it('replays the warning before the student has to choose', () => {
    const again = play(blockedHallway, ['repeat'], blocked())
    expect(again.utterance.text).toContain('blocked. Stop here')
    expect(again.utterance.haptic).toBe('obstacle')
  })

  it.each([
    ['declining', ['start', known, 'no thanks']],
    ['no other route', ['start', unknownRoute]],
  ])('after %s, stays paused and offers only help or stopping', (_name, lines) => {
    const state = play(blockedHallway, lines)
    expect(now(blockedHallway, state).status).toBe('paused')
    expect(labels(blockedHallway, state)).toEqual(['Get help', 'Stop guidance'])
  })

  it('never claims the path is clear', () => {
    const speech = Object.keys(blockedHallway.steps).map((id) => getStep(blockedHallway, id).speech)
    expect(speech.join(' ')).not.toMatch(/path is clear|safe to (walk|continue)/i)
  })

  // Screen coordinates have y pointing down, so a positive cross product is a right turn.
  it.each([
    ['turn1', places.inWestHall, places.corner, places.pastCorner],
    ['turn2', places.corner, places.pastCorner, detour.northWest],
    ['turn3', places.pastCorner, detour.northWest, detour.rejoin],
    ['turn4', detour.northWest, detour.rejoin, places.door40],
  ] as [string, Point, Point, Point][])('%s turns the way the floor plan shows', (id, a, b, c) => {
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
    expect(getStep(blockedHallway, id).haptic).toBe(cross > 0 ? 'right' : 'left')
    expect(getStep(blockedHallway, id).speech).toContain(`Turn ${cross > 0 ? 'right' : 'left'} now`)
  })

  it('draws the cart between the student and Room 40, and the other route avoids it', () => {
    expect(detour.cart[0]).toBeLessThan(places.inWestHall[0])
    expect(detour.cart[0]).toBeGreaterThan(detour.rejoin[0])
    const room = rooms[0].find((r) => r.label === 'Room 40')!
    expect(detour.northWest[0]).toBeGreaterThan(room.x + room.width)
  })
})

describe('lost visitor and help requests (Phase I scenario 3)', () => {
  const toConfirm = ['help', 'caretaker']
  const calling = [...toConfirm, 'confirm']

  it('pauses guidance and reads the contacts when the visitor says help', () => {
    const start = createSession(lostVisitor)
    expect(start.utterance.text).toContain('Guidance is paused')
    expect(play(lostVisitor, ['help']).utterance.text).toMatch(/Jordan.*campus access desk/)
  })

  it('reads the chosen contact back and asks before sending anything', () => {
    const state = play(lostVisitor, toConfirm)
    expect(state.stepId).toBe('helpConfirmJordan')
    expect(state.utterance.text).toMatch(/You chose Jordan.*Do you want to request help/)
  })

  it('shows connecting and connected as different results', () => {
    const waiting = play(lostVisitor, calling)
    expect(waiting.utterance.text).toContain('You are not connected yet')
    const connected = play(lostVisitor, ['!Jordan answers'], waiting)
    expect(connected.utterance.text).toContain('You are connected to Jordan')
    expect(connected.utterance.text).toContain('does not mean they know where you are')
  })

  it('does not share location unless the visitor chooses to', () => {
    expect(play(lostVisitor, calling).utterance.text).toContain('does not include your location')
    const shared = play(lostVisitor, [...toConfirm, 'confirm and share my location'])
    expect(shared.utterance.text).toContain('includes your last known location, which may be wrong')
    expect(play(lostVisitor, ['!Jordan answers'], shared).stepId).toBe('helpConnectedJordanShared')
  })

  it('lets the visitor correct the wrong contact before confirming', () => {
    expect(play(lostVisitor, [...toConfirm, 'change contact', 'desk']).stepId).toBe('helpConfirmDesk')
  })

  it('contacts no one if cancelled before confirming', () => {
    const state = play(lostVisitor, [...toConfirm, 'cancel'])
    expect(state.utterance.text).toContain('I did not contact anyone')
  })

  it('does not claim cancelling undoes a request that already started', () => {
    const state = play(lostVisitor, [...calling, 'cancel request'])
    expect(state.utterance.text).toContain('may already have received your request')
    expect(state.utterance.text).not.toContain('did not contact anyone')
  })

  it('says a failed request did not connect, then offers another contact or cancel', () => {
    const state = play(lostVisitor, [...calling, '!Jordan cannot be reached'])
    expect(state.utterance.text).toContain('did not connect')
    expect(labels(lostVisitor, state)).toEqual(['Try Campus access desk', 'Cancel'])
    expect(play(lostVisitor, ['cancel'], state).utterance.text).toContain('may already have received')
  })

  it.each(Object.keys(lostVisitor.steps).filter((id) => id !== 'stopped'))(
    '%s stays paused or waiting, says location is uncertain, and gives no direction',
    (id) => {
      const step = getStep(lostVisitor, id)
      expect(['paused', 'confirm']).toContain(step.status)
      expect(step.speech).toMatch(/not sure where you are|do not know where you are|location is still uncertain/i)
      expect(step.speech).not.toMatch(direction)
    },
  )

  it('answers "where am I" without guessing', () => {
    expect(play(lostVisitor, ['where am I']).utterance.text).toContain('I will not guess')
  })
})

describe('guidance settings (Phase I scenario 4)', () => {
  const edit = ['settings', 'change settings']
  const draftOf = (state: SessionState) => state.draft as Preferences

  it('reads the current volume and repetition first', () => {
    expect(play(settings, ['settings']).utterance.text).toContain('volume level 3 of 5 and standard repeats')
  })

  it('previews louder and fewer repeats without saving them', () => {
    const state = play(settings, [...edit, 'louder', 'fewer repeats', 'preview'])
    expect(draftOf(state)).toMatchObject({ volume: 0.8, repetition: 'fewer' })
    expect(state.utterance.text).toContain('Proposed, not saved: volume level 4 of 5, fewer repeats')
    expect(state.utterance.text).toContain('Sample only')
    expect(now(settings, state).previewDraft).toBe(true)
    expect(saved.volume).toBe(0.6)
  })

  it('says the sample twice with standard repeats and once with fewer', () => {
    const count = (lines: string[]) => play(settings, lines).utterance.text.split('Sample only').length - 1
    expect(count([...edit, 'louder', 'preview'])).toBe(2)
    expect(count([...edit, 'fewer repeats', 'preview'])).toBe(1)
  })

  it('lets the user choose a louder level when the sample is still too quiet', () => {
    const state = play(settings, [...edit, 'louder', 'preview', 'change settings', 'louder', 'preview'])
    expect(draftOf(state).volume).toBe(1)
  })

  it('stops at the loudest level', () => {
    expect(draftOf(play(settings, [...edit, 'louder', 'louder', 'louder', 'louder'])).volume).toBe(1)
  })

  it('keeps the previous settings when a choice is not understood', () => {
    const before = play(settings, [...edit, 'louder'])
    const after = transition(settings, before, { type: 'command', text: 'purple' }, data(saved))
    expect(after.utterance.text).toContain('Please say it again')
    expect(after.draft).toEqual(before.draft)
    expect(after.stepId).toBe('adjust')
  })

  it.each([
    ['while adjusting', [...edit, 'louder', 'cancel']],
    ['after a preview', [...edit, 'louder', 'preview', 'cancel']],
  ])('discards the draft when cancelled %s', (_name, lines) => {
    const state = play(settings, lines)
    expect(state.draft).toBeNull()
    expect(state.utterance.text).toContain('previous settings remain: volume level 3 of 5')
  })

  it('offers save only after a preview', () => {
    for (const id of Object.keys(settings.steps)) {
      const offersSave = getStep(settings, id).choices.some((c) => c.to === 'saving')
      expect(offersSave).toBe(id === 'preview' || id === 'saveFailed')
    }
  })

  it('says saved only after the server confirms', () => {
    const saving = play(settings, [...edit, 'louder', 'preview', 'save'])
    expect(saving.utterance.text).not.toMatch(/are saved/)
    const stored = draftOf(saving)
    const done = transition(settings, saving, { type: 'requestResult', outcome: 'ok' }, data(stored))
    expect(done.utterance.text).toContain('Your settings are saved: volume level 4 of 5')
    expect(done.draft).toBeNull()
  })

  it('keeps the draft and says so when a save is not confirmed', () => {
    const saving = play(settings, [...edit, 'louder', 'preview', 'save'])
    const failed = transition(settings, saving, { type: 'requestResult', outcome: 'failed' }, data(saved))
    expect(failed.utterance.text).toContain('could not confirm')
    expect(draftOf(failed).volume).toBe(0.8)
    expect(play(settings, ['try again'], failed).stepId).toBe('saving')
  })

  it('ignores a save result when nothing is being saved', () => {
    const state = play(settings, edit)
    expect(transition(settings, state, { type: 'requestResult', outcome: 'ok' }, data(saved))).toBe(state)
  })

  it('sends a caretaker choice to preview for the user to approve', () => {
    const state = play(settings, [...edit, '!Caretaker picks louder and fewer repeats'])
    expect(state.stepId).toBe('preview')
    expect(draftOf(state)).toMatchObject({ volume: 0.8, repetition: 'fewer' })
  })

  it('only ever proposes values the server accepts', () => {
    const lines = [...edit, 'more settings']
    for (const word of ['faster', 'slower', 'larger text', 'smaller text', 'vibration']) {
      let state = play(settings, lines)
      for (let i = 0; i < 8; i++) {
        state = play(settings, [word], state)
        expect(invalidFields(draftOf(state))).toEqual([])
      }
    }
  })

  it('never offers to turn off warnings or turns', () => {
    const choices = Object.keys(settings.steps).flatMap((id) => getStep(settings, id).choices.map((c) => c.label))
    expect(choices.join(' ')).not.toMatch(/warning|turns|mute/i)
  })
})
