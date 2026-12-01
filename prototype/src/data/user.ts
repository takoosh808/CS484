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
  /** "vibration" leaves plain turn cues to vibration. Everything else is still spoken. */
  guidanceMode: 'both' | 'audio' | 'vibration'
  /** Support contacts the user has allowed. Only these are ever offered or contacted. */
  contactJordan: boolean
  contactDesk: boolean
  /** Offer a routine suggestion at 8:45, while tracking is on. */
  timedSuggestions: boolean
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
  /** Rooms the user chose to save. */
  places: string[]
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
    guidanceMode: 'both',
    // The fictional test user has already allowed both. Getting started can change this.
    contactJordan: true,
    contactDesk: true,
    timedSuggestions: false,
  },
  trips: [],
  schedule: [],
  places: [],
})
