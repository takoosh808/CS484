import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { defaultUser, type Preferences, type User } from '../src/data/user.ts'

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
}

/** Returns the names of fields that are unknown or out of range. */
export function invalidFields(patch: object): string[] {
  return Object.entries(patch)
    .filter(([key, value]) => !Object.hasOwn(rules, key) || !rules[key as keyof Preferences](value))
    .map(([key]) => key)
}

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
      return { ...fallback, preferences: { ...fallback.preferences, ...Object.fromEntries(valid) } }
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
    reset: () => write(defaultUser()),
  }
}
