/** Shared by the browser app and the server. Keep it free of Node imports. */
export interface Preferences {
  volume: number
  speechRate: number
  repetition: 'standard' | 'fewer'
  vibration: 'off' | 'low' | 'high'
  textScale: number
  shareLocation: boolean
  trackRoutines: boolean
  /** How to change floors. "ask" means THEIA highlights neither. */
  floorRoute: 'ask' | 'elevator' | 'stairs'
}

/** One entry in the optional routine history. */
export interface Trip {
  destination: string
  at: string
}

export interface User {
  id: string
  name: string
  preferences: Preferences
  trips: Trip[]
  /** An imported daily schedule of destinations. */
  schedule: string[]
}

/** Sharing and routine tracking start off (Phase II WRS NFR-9). */
export const defaultUser = (): User => ({
  id: 'test-user',
  name: 'Test user',
  preferences: {
    volume: 0.6,
    speechRate: 1,
    repetition: 'standard',
    vibration: 'high',
    textScale: 1,
    shareLocation: false,
    trackRoutines: false,
    floorRoute: 'ask',
  },
  trips: [],
  schedule: [],
})
