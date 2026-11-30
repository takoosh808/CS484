import { describe, expect, it } from 'vitest'
import { places, roomName, rooms, type Floor } from '../src/data/building.ts'
import { classroom } from '../src/data/scenarios/classroom.ts'
import { exitPath, stairsDirection, type Transfer } from '../src/data/scenarios/floors.ts'
import { scenarios } from '../src/data/scenarios/index.ts'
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

const at = (stepId: string): SessionState => ({ ...createSession(classroom), stepId })
const now = (state: SessionState) => getStep(classroom, state.stepId)
const spoken = (state: SessionState) => state.log.filter((e) => e.actor === 'theia').map((e) => e.text)
const to40 = ["I'm at the main entrance", 'Room 40', 'yes', 'start']
const toTurn = [...to40, '!Stevie reaches the corner']
const lose = '!Location becomes uncertain'
const find = '!Location is confirmed again'

/** A walking or turning direction. */
const direction = /\b(walk|turn)\b.*\b(steps|left|right|now|around)\b/i

describe('classroom trip (Phase I scenario 1)', () => {
  it('follows the slide steps from starting point to arrival', () => {
    const state = play([...toTurn, '!Stevie completes the turn', '!Stevie reaches the door of Room 40'])
    expect(state.stepId).toBe('arrived40')
    expect(spoken(state)).toContain('Walk ahead 10 steps, then turn left.')
    expect(state.utterance.haptic).toBe('arrived')
  })

  it('reads back the start and destination before calculating a route', () => {
    const state = play(['entrance', 'Room 40'])
    expect(state.utterance.text).toMatch(/main entrance.*Room 40\..*correct/)
    expect(now(state).map?.route).toBeUndefined()
  })

  it('lets the user correct the classroom or the starting point', () => {
    expect(play(['entrance', 'Room 40', 'change classroom']).stepId).toBe('askDestination')
    expect(play(['entrance', 'Room 40', 'change starting point']).stepId).toBe('askStart')
  })

  it('waits for the user to be ready before the first instruction', () => {
    const state = play(['entrance', '40', 'yes'])
    expect(state.stepId).toBe('ready40')
    expect(spoken(state).join(' ')).not.toMatch(direction)
  })

  it('vibrates for the turn only at the corner', () => {
    expect(play(to40).utterance.haptic).toBeUndefined()
    expect(play(toTurn).utterance).toMatchObject({ text: 'Turn left now.', haptic: 'left' })
  })

  it('repeats the current instruction, and stops on request', () => {
    expect(play([...to40, 'repeat']).utterance.text).toBe('Walk ahead 10 steps, then turn left.')
    expect(play([...to40, 'stop']).stepId).toBe('stopped')
  })
})

describe('room names', () => {
  const everyText = scenarios.flatMap((s) =>
    Object.keys(s.steps).flatMap((id) => {
      const step = getStep(s, id)
      return [step.title, step.detail ?? '', step.speech, ...step.choices.map((c) => c.label)]
    }),
  )

  it('writes every room as a number', () => {
    expect(everyText.join(' | ')).not.toMatch(/room (four|fourteen|forty|one|two)\b/i)
  })

  it('uses only Rooms 40, 140 and 240, plus the unclear "Room 4"', () => {
    const named = new Set(everyText.join(' ').match(/Room \d+/g))
    expect([...named].sort()).toEqual(['Room 140', 'Room 240', 'Room 4', 'Room 40'])
  })

  it('highlights no choice where the choices are equal', () => {
    for (const id of ['askDestination', 'unclear', 'transfer_1', 'transfer_2', 'help', 'elevatorOn_2_1']) {
      const choices = getStep(classroom, id).choices
      expect(choices[0].primary, id).toBe(false)
      expect(choices.some((c) => c.primary), id).toBe(false)
    }
  })

  it('offers each real room, leading to its own floor', () => {
    const choices = getStep(classroom, 'askDestination').choices
    expect(choices.map((c) => [c.label, c.to])).toEqual([
      ['Room 40', 'confirm_0'],
      ['Room 140', 'confirm_1'],
      ['Room 240', 'confirm_2'],
      ['Room 4', 'unclear'],
    ])
  })
})

describe('classroom what-if cases', () => {
  it('asks which room is meant when the number is unclear', () => {
    const unclear = play(['entrance', 'Room 4'])
    expect(unclear.utterance.text).toContain('Room 40, Room 140, or Room 240')
    expect(now(unclear).choices.map((c) => c.label)).toEqual(['Room 40', 'Room 140', 'Room 240', 'Cancel'])
    expect(play(['140'], unclear).stepId).toBe('confirm_1')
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
      ['yes', 'start', '!Stevie is back at the corner', '!Stevie completes the turn', '!Stevie reaches the door of Room 40'],
      missed,
    )
    expect(done.stepId).toBe('arrived40')
    expect(spoken(done)).toContain('Turn right now.')
  })

  it('gives no new route if the user cannot confirm where they are', () => {
    const state = play([...toTurn, '!Stevie misses the turn', "I'm not sure"])
    expect(now(state).choices.map((c) => c.to)).not.toContain('newRoute')
  })

  it('offers help or cancel when there is no usable route', () => {
    const state = play(['entrance', '40', '!No usable route can be found'])
    expect(now(state).choices.map((c) => c.label)).toEqual(['Get help', 'Cancel'])
  })

  it('contacts no one until the user chooses a contact and confirms', () => {
    const state = play(['entrance', '40', '!No usable route can be found', 'help'])
    expect(state.stepId).toBe('help')
    expect(state.utterance.text).toContain('Who would you like')
  })
})

describe('lost location, on every walking and riding step', () => {
  const guiding = Object.keys(classroom.steps)
    .map((id) => [id, getStep(classroom, id)] as const)
    .filter(([, step]) => step.status === 'guiding')

  it('includes the elevator and stairs steps', () => {
    expect(guiding.some(([id]) => id === 'elevatorGo_0_2_1')).toBe(true)
    expect(guiding.some(([id]) => id === 'stairsFinal_0')).toBe(true)
  })

  it.each(guiding)('%s can be stopped, pauses safely, and resumes only when the user is ready', (id, step) => {
    expect(step.choices.map((c) => c.to)).toContain('stopped')
    const lost = play([lose], at(id))
    expect(lost.utterance.text).not.toMatch(direction)
    expect(lost.utterance.haptic).toBeUndefined()
    expect(now(lost).map).toMatchObject({ uncertain: true })
    expect(now(lost).choices.map((c) => c.to)).toContain('help')

    const found = play([find], lost)
    expect(found.stepId).not.toBe(id)
    expect(found.utterance.text).not.toMatch(direction)
    expect(play(['continue'], found).stepId).toBe(id)
  })

  it('gives no direction from any paused step', () => {
    for (const step of Object.keys(classroom.steps).map((id) => getStep(classroom, id))) {
      if (step.status !== 'paused') continue
      expect(step.speech).not.toMatch(direction)
      expect(step.haptic).toBeUndefined()
    }
  })
})

const kinds: Transfer[] = ['elevator', 'stairs']
const floors: Floor[] = [0, 1, 2]
/** Every way to be changing floors: from any floor toward the floor of Room 140 or 240. */
const trips = kinds.flatMap((kind) =>
  ([1, 2] as Floor[]).flatMap((target) => floors.filter((f) => f !== target).map((from) => [kind, from, target] as const)),
)

describe('floors', () => {
  it.each([
    ['140', 1],
    ['240', 2],
  ])('Room %s asks for elevator or stairs without choosing', (room, floor) => {
    const state = play(['entrance', room, 'yes'])
    expect(state.utterance.text).toBe(`Room ${room} is on floor ${floor}. Would you like the elevator or the stairs?`)
  })

  it.each(trips)('%s from floor %i toward floor %i offers floors 0, 1 and 2 partway', (kind, from, target) => {
    const partway = play(
      [kind === 'elevator' ? '!Stevie enters the elevator' : '!Stevie reaches the landing'],
      at(`${kind}At_${from}_${target}`),
    )
    const choices = now(partway).choices
    expect(choices.filter((c) => !c.exit).map((c) => c.label)).toEqual(['Floor 0', 'Floor 1', 'Floor 2'])
    expect(choices.find((c) => c.primary)?.label).toBe(`Floor ${target}`)
    // Losing location here must not lose the question.
    expect(play([lose, find, 'continue'], partway).stepId).toBe(partway.stepId)

    for (const chosen of floors) {
      const arrived = play([`floor ${chosen}`, `!Stevie reaches floor ${chosen}`], partway)
      expect(arrived.utterance.text).toContain(`You are on floor ${chosen}`)
      const labels = now(arrived).choices.map((c) => c.label)
      if (chosen === target) {
        expect(labels).toEqual(['Continue guidance', 'Stop guidance'])
      } else {
        expect(labels).toEqual([roomName(chosen), `Floor ${target}`, 'Stop guidance'])
        // Going on to the original floor leads to the floor choice again.
        expect(play([`floor ${target}`], arrived).stepId).toBe(`${kind}At_${chosen}_${target}`)
      }
    }
  })

  it('never tells the user the elevator was operated for them', () => {
    const state = play(['floor 1'], at('elevatorMid_0_2'))
    expect(state.utterance.text).toBe('Press the button for floor 1 in the elevator. I cannot press it for you.')
  })

  it.each([
    // Leaving floor 0 for floor 2, the landing is between floors 0 and 1.
    [0, 2, 0, 'Go back down'],
    [0, 2, 1, 'Continue up'],
    [0, 2, 2, 'Continue up'],
    // Leaving floor 2 for floor 1, the landing is between floors 2 and 1.
    [2, 1, 2, 'Go back up'],
    [2, 1, 1, 'Continue down'],
    [2, 1, 0, 'Continue down'],
  ] as const)('on the stairs from %i toward %i, choosing %i says "%s"', (from, target, chosen, words) => {
    expect(stairsDirection(from, target, chosen)).toBe(words)
  })

  /** Takes the first event at each step, from leaving the elevator or stairs to the door. */
  const walkToDoor = (kind: Transfer, floor: Floor, from: SessionState) => {
    let state = from
    const seen: SessionState[] = []
    while (state.stepId !== `${kind}Arrived_${floor}`) {
      state = transition(classroom, state, { type: 'event', index: 0 })
      seen.push(state)
      if (seen.length > 10) throw new Error('never arrived')
    }
    return seen
  }

  it.each(kinds.flatMap((kind) => floors.map((floor) => [kind, floor] as const)))(
    'leaving the %s on floor %i reaches the room on that floor',
    (kind, floor) => {
      const seen = walkToDoor(kind, floor, at(`${kind}Exit_${floor}`))
      expect(seen.at(-1)!.utterance.text).toContain(`You have arrived. ${roomName(floor)} is on your`)
    },
  )

  it('completes a trip to Room 240 after stopping on floor 1', () => {
    const wrong = play([
      'entrance', '240', 'yes', 'stairs', 'start',
      '!Stevie gets close to the stairs', '!Stevie reaches the stairs', '!Stevie reaches the landing',
      'floor 1', '!Stevie reaches floor 1',
    ])
    const right = play(['floor 2', '!Stevie reaches the landing', 'floor 2', '!Stevie reaches floor 2', 'continue'], wrong)
    expect(walkToDoor('stairs', 2, right).at(-1)!.utterance.text).toContain('Room 240')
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

const centre = (floor: Floor, label: string): Point => {
  const room = rooms[floor].find((r) => r.label === label)!
  return [room.x + room.width / 2, room.y + room.height / 2]
}

describe('directions agree with the floor plan', () => {
  it.each([
    ['turnNow', places.entrance, places.corner, places.door40],
    ['turnRight', places.pastCorner, places.corner, places.door40],
  ] as const)('%s turns the correct way', (id, from, corner, to) => {
    const side = sideOf(from, corner, to)
    expect(getStep(classroom, id).speech).toBe(`Turn ${side} now.`)
    expect(getStep(classroom, id).haptic).toBe(side)
  })

  it.each(kinds.flatMap((kind) => floors.map((floor) => [kind, floor] as const)))(
    'every turn and the door side from the %s on floor %i',
    (kind, floor) => {
      const path = exitPath(kind, floor)
      const points = [places[kind], ...path.turns.map((t) => t.at), path.door]
      path.turns.forEach((turn, i) => {
        const side = sideOf(points[i], points[i + 1], points[i + 2])
        const step = getStep(classroom, `${kind}Turn_${floor}_${i}`)
        expect(step.speech.startsWith(`Turn ${side} now.`)).toBe(true)
        expect(step.haptic).toBe(side)
      })
      const doorSide = sideOf(path.finalFrom, path.door, centre(floor, roomName(floor)))
      expect(getStep(classroom, `${kind}Arrived_${floor}`).speech).toContain(`on your ${doorSide}`)
    },
  )

  it('Room 40 is on the right at the end of the slide path', () => {
    const side = sideOf(places.corner, places.door40, centre(0, 'Room 40'))
    expect(getStep(classroom, 'arrived40').speech).toContain(`on your ${side}`)
  })

  it.each([
    ['elevator', 'Elevator'],
    ['stairs', 'Stairs'],
  ] as const)('the %s is on the side THEIA says', (kind, label) => {
    const side = sideOf(places.entrance, places.nearElevator, centre(0, label))
    expect(getStep(classroom, `${kind}Near_2`).speech).toContain(`on your ${side}`)
  })
})
