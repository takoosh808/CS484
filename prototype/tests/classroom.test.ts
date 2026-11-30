import { describe, expect, it } from 'vitest'
import { places, rooms } from '../src/data/building.ts'
import { classroom } from '../src/data/scenarios/classroom.ts'
import { createSession, getStep, transition } from '../src/engine/engine.ts'
import type { Point, SessionState } from '../src/engine/types.ts'

/** Each line is something the user says, or "!" followed by a presenter event. */
function play(lines: string[], from: SessionState = createSession(classroom)): SessionState {
  return lines.reduce((state, line) => {
    if (!line.startsWith('!')) {
      const next = transition(classroom, state, { type: 'command', text: line })
      if (next.utterance.text.startsWith("I didn't understand")) throw new Error(`"${line}" at ${state.stepId}`)
      return next
    }
    const events = getStep(classroom, state.stepId).events ?? []
    const index = events.findIndex((event) => event.label === line.slice(1))
    if (index < 0) throw new Error(`no event "${line}" at ${state.stepId}`)
    return transition(classroom, state, { type: 'event', index })
  }, from)
}

const spoken = (state: SessionState) => state.log.filter((e) => e.actor === 'theia').map((e) => e.text)
const to114 = ["I'm at the main entrance", 'Room 114', 'yes', 'start']
const toTurn = [...to114, '!Stevie reaches the corner']
const lose = '!Location becomes uncertain'
const find = '!Location is confirmed again'

/** A walking or turning direction. */
const direction = /\b(walk|turn)\b.*\b(steps|left|right|now|around)\b/i

describe('classroom trip (Phase I scenario 1)', () => {
  it('follows the slide steps from starting point to arrival', () => {
    const state = play([...toTurn, '!Stevie completes the turn', '!Stevie reaches the door of Room 114'])
    expect(state.stepId).toBe('arrived114')
    expect(spoken(state)).toContain('Walk ahead 10 steps, then turn left.')
    expect(state.utterance.haptic).toBe('arrived')
  })

  it('reads back the start and destination before calculating a route', () => {
    const state = play(['entrance', 'Room 114'])
    expect(state.utterance.text).toMatch(/main entrance.*Room 114.*correct/)
    expect(getStep(classroom, state.stepId).map?.route).toBeUndefined()
  })

  it('lets the user correct the classroom or the starting point', () => {
    expect(play(['entrance', 'Room 114', 'change classroom']).stepId).toBe('askDestination')
    expect(play(['entrance', 'Room 114', 'change starting point']).stepId).toBe('askStart')
  })

  it('waits for the user to be ready before the first instruction', () => {
    const state = play(['entrance', '114', 'yes'])
    expect(state.stepId).toBe('ready114')
    expect(spoken(state).join(' ')).not.toMatch(direction)
  })

  it('vibrates for the turn only at the corner', () => {
    expect(play(to114).utterance.haptic).toBeUndefined()
    expect(play(toTurn).utterance).toMatchObject({ text: 'Turn left now.', haptic: 'left' })
  })

  it('repeats the current instruction, and stops on request', () => {
    expect(play([...to114, 'repeat']).utterance.text).toBe('Walk ahead 10 steps, then turn left.')
    expect(play([...to114, 'stop']).stepId).toBe('stopped')
  })
})

describe('classroom what-if cases', () => {
  it('asks the user to clarify an unclear room before confirming it', () => {
    const unclear = play(['entrance', 'room fourteen'])
    expect(unclear.utterance.text).toContain('Room 114 or Room 214')
    expect(play(['114'], unclear).stepId).toBe('confirm114')
  })

  it('does not start without a starting point', () => {
    const state = play(["I'm not sure"])
    expect(state.stepId).toBe('unknownStart')
    expect(spoken(state).join(' ')).not.toMatch(direction)
  })

  it('pauses after a missed turn and confirms position before offering a new route', () => {
    const missed = play([...toTurn, '!Stevie misses the turn'])
    expect(missed.utterance.text).toContain('paused')
    expect(missed.utterance.text).not.toMatch(direction)
    expect(play(['yes'], missed).stepId).toBe('newRoute')
    const done = play(
      ['yes', 'start', '!Stevie is back at the corner', '!Stevie completes the turn', '!Stevie reaches the door of Room 114'],
      missed,
    )
    expect(done.stepId).toBe('arrived114')
    expect(spoken(done)).toContain('Turn right now.')
  })

  it('gives no new route if the user cannot confirm where they are', () => {
    const state = play([...toTurn, '!Stevie misses the turn', "I'm not sure"])
    expect(getStep(classroom, state.stepId).choices.map((c) => c.to)).not.toContain('newRoute')
  })

  it('offers help or cancel when there is no usable route', () => {
    const state = play(['entrance', '114', '!No usable route can be found'])
    expect(getStep(classroom, state.stepId).choices.map((c) => c.label)).toEqual(['Get help', 'Cancel'])
  })

  it('never claims that help was contacted', () => {
    const state = play(['entrance', '114', '!No usable route can be found', 'help'])
    expect(state.utterance.text).toContain('No one has been contacted')
  })
})

describe('lost location, on every walking step', () => {
  const walking = Object.entries(classroom.steps).filter(([, step]) => step.status === 'guiding')

  it('covers every leg of all routes', () => {
    expect(walking).toHaveLength(17)
  })

  it.each(walking)('%s can be stopped, pauses safely, and resumes only when the user is ready', (id, step) => {
    expect(step.choices.map((c) => c.to)).toContain('stopped')
    const at: SessionState = { ...createSession(classroom), stepId: id }
    const lost = play([lose], at)
    expect(lost.utterance.text).not.toMatch(direction)
    expect(lost.utterance.haptic).toBeUndefined()
    expect(getStep(classroom, lost.stepId).map).toMatchObject({ uncertain: true })
    expect(getStep(classroom, lost.stepId).choices.map((c) => c.to)).toContain('help')

    const found = play([find], lost)
    expect(found.stepId).not.toBe(id)
    expect(found.utterance.text).not.toMatch(direction)
    expect(play(['continue'], found).stepId).toBe(id)
  })

  it('gives no direction from any paused step', () => {
    for (const step of Object.values(classroom.steps).filter((s) => s.status === 'paused')) {
      expect(step.speech).not.toMatch(direction)
      expect(step.haptic).toBeUndefined()
    }
  })
})

describe('floor change (WRS FR-6 and test T01)', () => {
  const start = ['entrance', 'Room 214', 'yes']

  it('asks the user to choose and does not choose for them', () => {
    const state = play(start)
    expect(state.utterance.text).toContain('elevator or the stairs')
  })

  it.each([
    ['Elevator', 'the elevator', 'left', 'elevatorArrived'],
    ['Stairs', 'the stairs', 'right', 'stairsArrived'],
  ])('%s route reaches Room 214 and confirms the new floor first', (choice, the, turn, end) => {
    const onFloor2 = play([...start, choice, 'start', `!Stevie gets close to ${the}`])
    expect(onFloor2.utterance.haptic).toBe('floor')
    const confirm = play([`!Stevie reaches ${the}`, '!Stevie reaches floor 2'], onFloor2)
    expect(confirm.utterance.text).toContain('You are on floor 2')
    const atTurn = play(['continue', '!Stevie reaches the hallway'], confirm)
    expect(atTurn.utterance).toMatchObject({ text: `Turn ${turn} now.`, haptic: turn })
    const done = play(['!Stevie completes the turn', '!Stevie reaches the door of Room 214'], atTurn)
    expect(done.stepId).toBe(end)
    expect(done.utterance.text).toContain('Room 214 is on your left')
  })
})

/*
  Spoken left and right must match the floor plan. Screen coordinates have y pointing
  down, so a positive cross product means the second direction is to the right.
*/
const sideOf = (from: Point, to: Point, target: Point) => {
  const [hx, hy] = [to[0] - from[0], to[1] - from[1]]
  const cross = hx * (target[1] - to[1]) - hy * (target[0] - to[0])
  if (cross === 0) throw new Error('target is straight ahead or behind')
  return cross > 0 ? 'right' : 'left'
}

const centre = (floor: 1 | 2, label: string): Point => {
  const room = rooms[floor].find((r) => r.label === label)!
  return [room.x + room.width / 2, room.y + room.height / 2]
}

describe('directions agree with the floor plan', () => {
  it.each([
    ['turnNow', places.entrance, places.corner, places.door114],
    ['turnRight', places.pastCorner, places.corner, places.door114],
    ['elevatorTurn', places.elevator, places.upstairsHall, places.door214],
    ['stairsTurn', places.stairs, places.upstairsHall, places.door214],
  ] as const)('%s turns the correct way', (id, from, corner, to) => {
    const side = sideOf(from, corner, to)
    expect(classroom.steps[id].speech).toBe(`Turn ${side} now.`)
    expect(classroom.steps[id].haptic).toBe(side)
  })

  // The centre of each room is compared with the last stretch of hallway before its door.
  it.each([
    ['arrived114', places.corner, places.door114, centre(1, 'Room 114')],
    ['elevatorArrived', places.upstairsHall, places.door214, centre(2, 'Room 214')],
    ['stairsArrived', places.upstairsHall, places.door214, centre(2, 'Room 214')],
  ] as const)('%s names the correct side for the door', (id, from, door, room) => {
    expect(classroom.steps[id].speech).toContain(`on your ${sideOf(from, door, room)}`)
  })

  it.each([
    ['elevator', 'Elevator'],
    ['stairs', 'Stairs'],
  ] as const)('the %s is on the side THEIA says', (kind, label) => {
    const side = sideOf(places.entrance, places.nearElevator, centre(1, label))
    expect(classroom.steps[`${kind}Near`].speech).toContain(`on your ${side}`)
  })
})
