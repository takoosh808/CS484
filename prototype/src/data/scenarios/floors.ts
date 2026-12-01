import type { Choice, MapState, Point, Step, StepDefinition } from '../../engine/types.ts'
import { places, roomName, type Floor } from '../building.ts'
import { arrivedSteps, leg, stopGuidance } from './shared.ts'

export type Transfer = 'elevator' | 'stairs'

const FLOORS: Floor[] = [0, 1, 2]
const floorWords = ['zero', 'one', 'two']

const on = (floor: Floor, user: Point, route?: Point[]): MapState => ({ floor, user, route })

interface Turn {
  at: Point
  side: 'left' | 'right'
  /** What to do after turning, when another turn follows. */
  then?: string
}

interface ExitPath {
  turns: Turn[]
  /** Where the last stretch of walking starts. */
  finalFrom: Point
  door: Point
  steps: number
  doorSide: 'left' | 'right'
}

/**
 * The walk from the elevator or stairs to the room on a floor.
 * Floor 0 has Room 40 at the west end. Floors 1 and 2 have their room just south.
 */
export function exitPath(kind: Transfer, floor: Floor): ExitPath {
  const elevator = kind === 'elevator'
  if (floor === 0) {
    return {
      turns: [
        { at: places.hallJoin, side: elevator ? 'right' : 'left', then: 'Then walk ahead to the corner.' },
        { at: places.corner, side: 'left' },
      ],
      finalFrom: places.alongWestHall,
      door: places.door40,
      steps: 6,
      doorSide: 'right',
    }
  }
  return {
    turns: [{ at: places.hallJoin, side: elevator ? 'left' : 'right' }],
    finalFrom: places.hallJoin,
    door: places.upperDoor,
    steps: 5,
    // Heading south, the room is to the east: on the left, whichever way the user came.
    doorSide: 'left',
  }
}

/**
 * Which way the user continues from the point halfway to the next floor,
 * after leaving `from` toward `target` and then choosing `chosen`.
 */
export function stairsDirection(from: Floor, target: Floor, chosen: Floor): string {
  const goingUp = target > from
  const carriesOn = goingUp ? chosen > from : chosen < from
  if (carriesOn) return goingUp ? 'Continue up' : 'Continue down'
  return goingUp ? 'Go back down' : 'Go back up'
}

/** Every elevator or stairs step: riding, choosing a floor, arriving and walking to a room. */
export function floorSteps(kind: Transfer, restart: Choice): Record<string, StepDefinition> {
  const elevator = kind === 'elevator'
  const the = elevator ? 'the elevator' : 'the stairs'
  const place = elevator ? places.elevator : places.stairs
  const toPlace: Point[] = [places.entrance, places.nearElevator, places.hallJoin, place]
  const side = elevator ? 'right' : 'left'
  const shared = { assumptions: ['SIM-1', 'ASM-4', 'ASM-6', 'DEC-3'], requirements: ['FR-4', 'FR-6'] }
  const midAssumptions = elevator ? ['SIM-10', 'DEC-16', 'SIM-1'] : ['ASM-16', 'DEC-16', 'ASM-6', 'SIM-1']
  const steps: Record<string, StepDefinition> = {}

  // From the main entrance to the elevator or stairs.
  for (const target of [1, 2] as Floor[]) {
    Object.assign(
      steps,
      leg({
        id: `${kind}Walk_${target}`,
        title: 'Walk ahead 8 steps',
        speech: `Walk ahead 8 steps. ${elevator ? 'The elevator' : 'The stairs'} will be on your ${side}.`,
        map: on(0, places.entrance, toPlace),
        next: { label: `Stevie gets close to ${the}`, to: `${kind}Near_${target}` },
        ...shared,
      }),
      leg({
        id: `${kind}Near_${target}`,
        title: `${elevator ? 'Elevator' : 'Stairs'} just ahead`,
        speech: `${elevator ? 'The elevator is' : 'The stairs are'} just ahead on your ${side}.`,
        haptic: 'floor',
        map: on(0, places.nearElevator, toPlace),
        next: { label: `Stevie reaches ${the}`, to: `${kind}At_0_${target}` },
        ...shared,
        assumptions: [...shared.assumptions, 'SIM-2'],
      }),
    )
  }

  // Changing floors. A trip can start from any floor except the one the route needs.
  for (const target of [1, 2] as Floor[]) {
    for (const from of FLOORS.filter((f) => f !== target)) {
      const trip = `${from}_${target}`
      const way = target > from ? 'up' : 'down'
      Object.assign(
        steps,
        leg({
          id: `${kind}At_${trip}`,
          title: elevator ? 'Enter the elevator' : `Take the stairs ${way}`,
          detail: `Your route goes to floor ${target}.`,
          speech: elevator
            ? `You are at the elevator. Your route goes to floor ${target}. Step inside when it is open.`
            : `You are at the stairs. Your route goes ${way} to floor ${target}. I will tell you when you reach the landing.`,
          map: on(from, place),
          next: {
            label: elevator ? 'Stevie enters the elevator' : 'Stevie reaches the landing',
            to: `${kind}Mid_${trip}`,
          },
          ...shared,
        }),
      )

      // Inside the elevator, or on the landing partway: the user may pick any floor.
      const mid = `${kind}Mid_${trip}`
      const midSteps = leg({
        id: mid,
        title: 'Which floor?',
        detail: `${elevator ? 'In the elevator' : 'On the stair landing'}. Your route goes to floor ${target}.`,
        speech: `${elevator ? 'You are in the elevator.' : 'You are on the landing. You can wait here.'} Your route goes to floor ${target}. Which floor do you want: 0, 1 or 2?`,
        map: on(from, place),
        assumptions: midAssumptions,
        requirements: ['FR-3', 'FR-6'],
      })
      midSteps[mid] = {
        ...midSteps[mid],
        status: 'confirm',
        choices: [
          ...FLOORS.map((floor) => ({
            label: `Floor ${floor}`,
            to: `${kind}Go_${trip}_${floor}`,
            say: [`${floor}`, `floor ${floorWords[floor]}`],
            primary: floor === target,
          })),
          stopGuidance,
        ],
      }
      Object.assign(steps, midSteps)

      for (const chosen of FLOORS) {
        const direction = stairsDirection(from, target, chosen)
        Object.assign(
          steps,
          leg({
            id: `${kind}Go_${trip}_${chosen}`,
            title: elevator ? `Press floor ${chosen}` : `${direction} to floor ${chosen}`,
            detail: elevator ? 'THEIA does not control the elevator.' : undefined,
            speech: elevator
              ? `Press the button for floor ${chosen} in the elevator. I cannot press it for you.`
              : `${direction} to floor ${chosen}.`,
            map: on(from, place),
            next: { label: `Stevie reaches floor ${chosen}`, to: `${kind}On_${target}_${chosen}` },
            ...shared,
            assumptions: elevator ? [...shared.assumptions, 'SIM-10'] : shared.assumptions,
          }),
        )
      }
    }

    // Arriving. THEIA never changes the destination without asking.
    for (const floor of FLOORS) {
      const matches = floor === target
      steps[`${kind}On_${target}_${floor}`] = {
        status: 'confirm',
        title: `You are on floor ${floor}`,
        detail: matches ? 'Continue when you are ready.' : `Your destination is on floor ${target}.`,
        speech: matches
          ? `You are on floor ${floor}. Say continue when you are ready.`
          : `You are on floor ${floor}. ${roomName(target)} is on floor ${target}. Do you want ${roomName(floor)} on this floor instead, or to go to floor ${target}?`,
        map: on(floor, place),
        choices: matches
          ? [{ label: 'Continue guidance', to: `${kind}Exit_${floor}`, say: ['continue'] }, stopGuidance]
          : [
              { label: roomName(floor), to: `${kind}Exit_${floor}`, say: [`${floor * 100 + 40}`], primary: false },
              {
                label: `Floor ${target}`,
                to: `${kind}At_${floor}_${target}`,
                say: [`${target}`, `floor ${floorWords[target]}`],
              },
              stopGuidance,
            ],
        assumptions: ['ASM-4', 'DEC-2', 'DEC-16', 'SIM-1'],
        requirements: ['FR-6'],
      }
    }
  }

  // From the elevator or stairs to the room.
  for (const floor of FLOORS) {
    const path = exitPath(kind, floor)
    const route: Point[] = [place, ...path.turns.map((t) => t.at), path.door]
    const room = roomName(floor)
    const walk = { ...shared, assumptions: ['ASM-1', 'ASM-4', 'ASM-5', 'DEC-3'] }
    const exit = elevator ? 'Leave the elevator' : 'Leave the stairs'

    Object.assign(
      steps,
      leg({
        id: `${kind}Exit_${floor}`,
        title: 'Walk ahead to the hallway',
        detail: `Then you will turn ${path.turns[0].side}.`,
        speech: `${exit} and walk ahead to the hallway. I will tell you when to turn ${path.turns[0].side}.`,
        map: on(floor, place, route),
        next: { label: 'Stevie reaches the hallway', to: `${kind}Turn_${floor}_0` },
        ...walk,
      }),
    )

    path.turns.forEach((turn, i) => {
      const last = i === path.turns.length - 1
      Object.assign(
        steps,
        leg({
          id: `${kind}Turn_${floor}_${i}`,
          title: `Turn ${turn.side} now`,
          detail: turn.then,
          speech: turn.then ? `Turn ${turn.side} now. ${turn.then}` : `Turn ${turn.side} now.`,
          haptic: turn.side,
          map: on(floor, turn.at, route),
          next: last
            ? { label: 'Stevie completes the turn', to: `${kind}Final_${floor}` }
            : { label: 'Stevie reaches the corner', to: `${kind}Turn_${floor}_${i + 1}` },
          ...shared,
          assumptions: ['ASM-4', 'DEC-3', 'SIM-2'],
        }),
      )
    })

    Object.assign(
      steps,
      leg({
        id: `${kind}Final_${floor}`,
        title: `Walk ahead ${path.steps} steps`,
        detail: `${room} will be on your ${path.doorSide}.`,
        speech: `Walk ahead ${path.steps} steps. ${room} will be on your ${path.doorSide}.`,
        map: on(floor, path.finalFrom, [path.finalFrom, path.door]),
        next: { label: `Stevie reaches the door of ${room}`, to: `${kind}Arrived_${floor}` },
        ...walk,
      }),
    )
    Object.assign(steps, arrivedSteps(`${kind}Arrived_${floor}`, room, on(floor, path.door), path.doorSide, restart))
  }

  return steps
}
