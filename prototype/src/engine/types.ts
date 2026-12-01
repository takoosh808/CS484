import type { Suggestion } from '../data/routine.ts'
import type { Preferences } from '../data/user.ts'

/** Drives the tactile strip and the status label on the phone. */
export type Status = 'ready' | 'confirm' | 'guiding' | 'paused' | 'arrived'

export type HapticId = 'left' | 'right' | 'obstacle' | 'arrived' | 'floor'

export type Point = [x: number, y: number]

/** The presenter's view of where the user really is. THEIA's phone screen never shows it. */
export interface MapState {
  floor: 0 | 1 | 2
  user: Point
  /** True when THEIA does not know the position, even though the presenter does. */
  uncertain?: boolean
  route?: Point[]
  /** Corridors that only some scenarios use. */
  extraCorridors?: Point[][]
  blocked?: Point
}

/** What the backend holds for the test user. */
export interface UserData {
  preferences: Preferences
  /** How many trips are in the routine history. */
  trips: number
  /** How many entries the imported schedule has. */
  schedule?: number
  suggestion?: Suggestion | null
  /** Rooms the user chose to save. */
  places?: string[]
  /** What THEIA can truthfully say about this computer's real sensors. */
  sensorReport?: string
}

export interface StepContext {
  /** The preferences saved for the test user. */
  saved: Preferences
  /** Proposed preferences. The same as saved until the user changes something. */
  draft: Preferences
  trips: number
  schedule: number
  suggestion: Suggestion | null
  places: string[]
}

/** Returns the new draft, or null to discard it. */
export type DraftUpdate = (context: StepContext) => Preferences | null

/** Something the user can do on the phone, by button or by saying it. */
export interface Choice {
  label: string
  to: string
  /** Extra phrases accepted as spoken commands, besides the label. */
  say?: string[]
  update?: DraftUpdate
  /** Sends something or deletes something. By voice, it must be said twice. */
  guarded?: boolean
  /** Cancels or stops. Shown below the other choices. */
  exit?: boolean
  /**
   * True highlights this choice. Otherwise the first one is highlighted, unless it is
   * marked false because the choices are equal and none should look preferred.
   */
  primary?: boolean
}

/** Something that happens to the user. Triggered from the presenter panel. */
export interface SimEvent {
  label: string
  to: string
  update?: DraftUpdate
}

/** Work the app asks the backend to do on entering a step. The result decides the next step. */
export interface BackendRequest {
  kind: 'savePreferences' | 'recordTrip' | 'deleteTrips' | 'importSchedule' | 'savePlace' | 'forgetPlaces'
  ok: string
  failed: string
  /** The backend declined on purpose, such as recording while tracking is off. */
  skipped?: string
  /** The room, when recording a trip or saving a place. */
  destination?: string
}

export type Outcome = 'ok' | 'skipped' | 'failed'

export interface Step {
  status: Status
  title: string
  detail?: string
  /** What THEIA says aloud when the step starts. */
  speech: string
  haptic?: HapticId
  map?: MapState
  choices: Choice[]
  events?: SimEvent[]
  assumptions: string[]
  requirements: string[]
  /** Speak and display this step using the draft preferences, so the user can try them. */
  previewDraft?: boolean
  request?: BackendRequest
  /** Moves on by itself if the user does not answer in time. */
  timeout?: { seconds: number; to: string }
  /** The kind of simulated event this step shows. Labeled on the phone (WRS FR-15). */
  simulated?: 'location loss' | 'obstacle' | 'fall' | 'network loss' | 'help request'
  /** The room reached here. Saved to routine history if the user turned tracking on. */
  visit?: string
}

/** Most steps are fixed. Some are worded from the user's saved data. */
export type StepDefinition = Step | ((context: StepContext) => Step)

export interface Scenario {
  id: string
  title: string
  /** The Phase I story of the same task without THEIA. */
  asIs?: { user: string; goal: string; story: string[] }
  /** A demonstration of requirements that no slide scenario or WRS test covers. */
  demo?: { requirements: string; howToRun: string }
  /** A demonstration test from Phase II WRS section 4.2. */
  wrsTest?: { scenario: string; expected: string; requirements: string; howToRun: string }
  start: string
  steps: Record<string, StepDefinition>
}

export interface Utterance {
  /** Increases every time THEIA speaks, so a repeat is spoken again. */
  id: number
  text: string
  haptic?: HapticId
}

export interface LogEntry {
  id: number
  actor: 'user' | 'theia' | 'simulation'
  text: string
}

export interface SessionState {
  stepId: string
  /** Unsaved preference changes, if any. */
  draft: Preferences | null
  utterance: Utterance
  log: LogEntry[]
  /** A guarded command heard once, waiting to be said again. */
  heard?: { stepId: string; index: number }
}

export type Action =
  | { type: 'choose'; index: number }
  | { type: 'event'; index: number }
  | { type: 'command'; text: string; source?: 'voice' }
  | { type: 'repeat' }
  | { type: 'requestResult'; outcome: Outcome }
  /** Names the step whose time ran out, so a late timer cannot affect another step. */
  | { type: 'timeout'; stepId: string }
  /** Says a walking instruction once more, when the user chose standard repeats. */
  | { type: 'remind'; stepId: string }
