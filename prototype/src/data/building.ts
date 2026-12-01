import type { Point } from '../engine/types.ts'

/*
  A fictional two-floor building, drawn with north at the top.
  The geometry must agree with the spoken directions: walking north from the entrance,
  "turn left" heads west, and Room 40 is then on the right (north) side.
*/

export const places = {
  entrance: [250, 180],
  corner: [250, 70],
  pastCorner: [250, 28],
  alongWestHall: [175, 70],
  inWestHall: [215, 70],
  door40: [100, 70],
  nearElevator: [250, 140],
  elevator: [263, 120],
  nearStairs: [250, 140],
  stairs: [237, 120],
  hallJoin: [250, 120],
  upperDoor: [250, 170],
} satisfies Record<string, Point>

/** The north hallway offered as the way around a blockage. */
export const detour = {
  northWest: [145, 28] as Point,
  rejoin: [145, 70] as Point,
  cart: [182, 70] as Point,
  corridors: [
    [places.pastCorner, [145, 28]],
    [
      [145, 28],
      [145, 70],
    ],
  ] as Point[][],
}

export type Floor = 0 | 1 | 2

/** Floor 0 is the entrance floor. Each floor has one classroom. */
export const roomName = (floor: Floor) => `Room ${floor * 100 + 40}`

export interface Room {
  label: string
  x: number
  y: number
  width: number
  height: number
}

const shafts: Room[] = [
  { label: 'Elevator', x: 271, y: 104, width: 52, height: 32 },
  { label: 'Stairs', x: 177, y: 104, width: 52, height: 32 },
]

const upperRoom = (floor: Floor): Room => ({ label: roomName(floor), x: 264, y: 154, width: 54, height: 32 })

export const rooms: Record<Floor, Room[]> = {
  0: [
    { label: roomName(0), x: 70, y: 24, width: 60, height: 32 },
    ...shafts,
    { label: 'Main entrance', x: 204, y: 190, width: 92, height: 22 },
  ],
  1: [upperRoom(1), ...shafts],
  2: [upperRoom(2), ...shafts],
}

const upperCorridors: Point[][] = [
  [[250, 70], places.upperDoor],
  [places.stairs, places.elevator],
]

/** Corridors as thick lines. */
export const corridors: Record<Floor, Point[][]> = {
  0: [
    [places.entrance, places.pastCorner],
    [places.corner, [60, 70]],
    [places.stairs, places.elevator],
  ],
  1: upperCorridors,
  2: upperCorridors,
}

/** Names a spot, for telling the user where THEIA last knew them to be. */
export function placeName([x, y]: Point, floor: Floor): string {
  const names: [Point, string][] = [
    [places.entrance, 'the main entrance'],
    [places.corner, 'the corner'],
    [places.pastCorner, 'just past the corner'],
    [places.alongWestHall, 'the west hallway'],
    [places.inWestHall, 'the west hallway'],
    [places.door40, 'the door of Room 40'],
    [places.upperDoor, `the door of ${roomName(floor)}`],
    [places.elevator, 'the elevator'],
    [places.stairs, 'the stairs'],
    [places.nearElevator, 'the hall near the elevator and stairs'],
    [places.hallJoin, 'the hall by the elevator and stairs'],
    [detour.northWest, 'the north hallway'],
    [detour.rejoin, 'the main hallway'],
  ]
  return names.find(([point]) => point[0] === x && point[1] === y)?.[1] ?? 'a hallway'
}
