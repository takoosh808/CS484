/** Drives the tactile strip and the status label on the phone. */
export type Status = 'ready' | 'confirm' | 'guiding' | 'paused' | 'arrived'

export type HapticId = 'left' | 'right' | 'obstacle' | 'arrived' | 'floor'

export type Point = [x: number, y: number]

/** The presenter's view of where the user really is. THEIA's phone screen never shows it. */
export interface MapState {
  floor: 1 | 2
  user: Point
  /** True when THEIA does not know the position, even though the presenter does. */
  uncertain?: boolean
  route?: Point[]
}

/** Something the user can do on the phone, by button or by saying it. */
export interface Choice {
  label: string
  to: string
  /** Extra phrases accepted as spoken commands, besides the label. */
  say?: string[]
}

/** Something that happens to the user. Triggered from the presenter panel. */
export interface SimEvent {
  label: string
  to: string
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
}

export interface Scenario {
  id: string
  title: string
  asIs: { user: string; goal: string; story: string[] }
  start: string
  steps: Record<string, Step>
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
  utterance: Utterance
  log: LogEntry[]
}

export type Action =
  | { type: 'choose'; index: number }
  | { type: 'event'; index: number }
  | { type: 'command'; text: string }
  | { type: 'repeat' }
