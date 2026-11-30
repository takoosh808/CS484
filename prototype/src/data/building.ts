import type { Point } from '../engine/types.ts'

/*
  A fictional two-floor building, drawn with north at the top.
  The geometry must agree with the spoken directions: walking north from the entrance,
  "turn left" heads west, and Room 114 is then on the right (north) side.
*/

export const places = {
  entrance: [250, 180],
  corner: [250, 70],
  pastCorner: [250, 28],
  alongWestHall: [175, 70],
  door114: [100, 70],
  nearElevator: [250, 140],
  elevator: [278, 120],
  nearStairs: [250, 140],
  stairs: [222, 120],
  upstairsHall: [250, 120],
  door214: [250, 170],
} satisfies Record<string, Point>

export interface Room {
  label: string
  x: number
  y: number
  width: number
  height: number
}

export const rooms: Record<1 | 2, Room[]> = {
  1: [
    { label: 'Room 114', x: 70, y: 24, width: 60, height: 32 },
    { label: 'Elevator', x: 264, y: 104, width: 50, height: 32 },
    { label: 'Stairs', x: 186, y: 104, width: 50, height: 32 },
    { label: 'Main entrance', x: 204, y: 190, width: 92, height: 22 },
  ],
  2: [
    { label: 'Room 214', x: 264, y: 154, width: 54, height: 32 },
    { label: 'Elevator', x: 264, y: 104, width: 50, height: 32 },
    { label: 'Stairs', x: 186, y: 104, width: 50, height: 32 },
  ],
}

/** Corridors as thick lines. */
export const corridors: Record<1 | 2, Point[][]> = {
  1: [
    [places.entrance, places.pastCorner],
    [places.corner, [60, 70]],
    [places.stairs, places.elevator],
  ],
  2: [
    [[250, 70], places.door214],
    [places.stairs, places.elevator],
  ],
}
