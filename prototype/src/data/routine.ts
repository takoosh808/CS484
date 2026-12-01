/** Routine history, schedules and next-destination suggestions (Phase II WRS FR-8). */
import type { User } from './user.ts'

/** A fictional daily class schedule, used to demonstrate importing one. */
export const SAMPLE_SCHEDULE = ['Room 140', 'Room 240', 'Room 40']

export interface Suggestion {
  destination: string
  /** Why THEIA suggests it, in words it can say aloud. */
  reason: string
}

/**
 * The next destination to offer, or null. Nothing is suggested while tracking is off.
 * An imported schedule comes first; otherwise the most frequent past destination.
 */
export function suggestNext(user: Pick<User, 'preferences' | 'trips' | 'schedule'>): Suggestion | null {
  if (!user.preferences.trackRoutines) return null

  if (user.schedule.length) {
    const last = user.trips.at(-1)?.destination
    // Before any trip, or after one that is not on the schedule, start from the top.
    const next = user.schedule[(user.schedule.indexOf(last ?? '') + 1) % user.schedule.length]
    return { destination: next, reason: 'it is next in your imported schedule' }
  }

  const counts = new Map<string, number>()
  for (const { destination } of user.trips) counts.set(destination, (counts.get(destination) ?? 0) + 1)
  const [top] = [...counts].sort((a, b) => b[1] - a[1])
  // One visit is not a routine.
  return top && top[1] >= 2 ? { destination: top[0], reason: `you have gone there ${top[1]} times` } : null
}
