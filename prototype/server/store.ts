import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { defaultUser, type Preferences, type Trip, type User } from '../src/data/user.ts'

const between = (min: number, max: number) => (v: unknown) => typeof v === 'number' && v >= min && v <= max
const oneOf = (...allowed: string[]) => (v: unknown) => typeof v === 'string' && allowed.includes(v)
const isBoolean = (v: unknown) => typeof v === 'boolean'

const rules: Record<keyof Preferences, (v: unknown) => boolean> = {
  volume: between(0, 1),
  speechRate: between(0.5, 2),
  repetition: oneOf('standard', 'fewer'),
  vibration: oneOf('off', 'low', 'high'),
  textScale: between(1, 1.5),
  shareLocation: isBoolean,
  trackRoutines: isBoolean,
  floorRoute: oneOf('ask', 'elevator', 'stairs'),
  guidanceMode: oneOf('both', 'audio', 'vibration'),
  contactJordan: isBoolean,
  contactDesk: isBoolean,
  timedSuggestions: isBoolean,
}

/** Returns the names of fields that are unknown or out of range. */
export function invalidFields(patch: object): string[] {
  return Object.entries(patch)
    .filter(([key, value]) => !Object.hasOwn(rules, key) || !rules[key as keyof Preferences](value))
    .map(([key]) => key)
}

export const isDestination = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 40

const MAX_TRIPS = 50
const MAX_PLACES = 10

export const isSchedule = (v: unknown): v is string[] =>
  Array.isArray(v) && v.length > 0 && v.length <= 10 && v.every(isDestination)

const isTrip = (v: unknown): v is Trip =>
  typeof v === 'object' && v !== null && isDestination((v as Trip).destination) && typeof (v as Trip).at === 'string'

export function createStore(file: string) {
  const write = (user: User) => {
    mkdirSync(dirname(file), { recursive: true })
    // Write then rename, so an interrupted save cannot leave half a file.
    writeFileSync(`${file}.tmp`, JSON.stringify(user, null, 2))
    renameSync(`${file}.tmp`, file)
    return user
  }

  const read = (): User => {
    const fallback = defaultUser()
    try {
      const saved = JSON.parse(readFileSync(file, 'utf8')) as Partial<User>
      const valid = Object.entries(saved.preferences ?? {}).filter(
        ([key, value]) => invalidFields({ [key]: value }).length === 0,
      )
      return {
        ...fallback,
        preferences: { ...fallback.preferences, ...Object.fromEntries(valid) },
        trips: Array.isArray(saved.trips) ? saved.trips.filter(isTrip) : [],
        schedule: isSchedule(saved.schedule) ? saved.schedule : [],
        places: Array.isArray(saved.places) ? saved.places.filter(isDestination).slice(0, MAX_PLACES) : [],
      }
    } catch {
      return fallback // No file yet, or an unreadable one: start from safe defaults.
    }
  }

  return {
    read,
    update: (patch: Partial<Preferences>) => {
      const user = read()
      return write({ ...user, preferences: { ...user.preferences, ...patch } })
    },
    /** Records nothing unless the user has turned tracking on (WRS FR-14). */
    recordTrip: (destination: string) => {
      const user = read()
      if (!user.preferences.trackRoutines) return { recorded: false, user }
      const trips = [...user.trips, { destination, at: new Date().toISOString() }].slice(-MAX_TRIPS)
      return { recorded: true, user: write({ ...user, trips }) }
    },
    /** A schedule is routine data too, so it needs the same opt-in. */
    importSchedule: (schedule: string[]) => {
      const user = read()
      if (!user.preferences.trackRoutines) return { imported: false, user }
      return { imported: true, user: write({ ...user, schedule }) }
    },
    /** Deletes all routine data: the trips and the imported schedule. */
    deleteTrips: () => write({ ...read(), trips: [], schedule: [] }),
    /** The user asks for each place to be saved, so this does not depend on routine tracking. */
    savePlace: (place: string) => {
      const user = read()
      return write({ ...user, places: [...user.places.filter((p) => p !== place), place].slice(-MAX_PLACES) })
    },
    forgetPlaces: () => write({ ...read(), places: [] }),
    reset: () => write(defaultUser()),
  }
}
