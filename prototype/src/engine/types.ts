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

export interface StepContext {
  /** The preferences saved for the test user. */
  saved: Preferences
  /** Proposed preferences. The same as saved until the user changes something. */
  draft: Preferences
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
  /** The app saves the draft, then moves according to the result. */
  save?: { ok: string; failed: string }
}

/** Most steps are fixed. Some are worded from the user's preferences. */
export type StepDefinition = Step | ((context: StepContext) => Step)

export interface Scenario {
  id: string
  title: string
  asIs: { user: string; goal: string; story: string[] }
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
}

export type Action =
  | { type: 'choose'; index: number }
  | { type: 'event'; index: number }
  | { type: 'command'; text: string }
  | { type: 'repeat' }
  | { type: 'saveResult'; ok: boolean }
