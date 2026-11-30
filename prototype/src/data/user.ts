/** Shared by the browser app and the server. Keep it free of Node imports. */
export interface Preferences {
  volume: number
  speechRate: number
  repetition: 'standard' | 'fewer'
  vibration: 'off' | 'low' | 'high'
  textScale: number
  shareLocation: boolean
  trackRoutines: boolean
}

export interface User {
  id: string
  name: string
  preferences: Preferences
}

/** Sharing and routine tracking start off (Phase II WRS NFR-9). */
export const defaultUser = (): User => ({
  id: 'test-user',
  name: 'Test user',
  preferences: {
    volume: 0.8,
    speechRate: 1,
    repetition: 'standard',
    vibration: 'high',
    textScale: 1,
    shareLocation: false,
    trackRoutines: false,
  },
})
