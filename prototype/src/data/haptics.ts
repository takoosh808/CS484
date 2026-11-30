import type { HapticId } from '../engine/types.ts'

export interface HapticPattern {
  meaning: string
  pattern: string
  pulses: ('short' | 'long')[]
  /** How many times the on-screen cue plays, to show a recurring pattern. */
  repeats?: number
}

/** Phase I WRS section 4.2.1. */
export const haptics: Record<HapticId, HapticPattern> = {
  left: { meaning: 'Turn left', pattern: '1 short pulse', pulses: ['short'] },
  right: { meaning: 'Turn right', pattern: '2 short pulses', pulses: ['short', 'short'] },
  obstacle: { meaning: 'Obstacle ahead, stop', pattern: '1 long pulse', pulses: ['long'] },
  arrived: { meaning: 'Arrived at destination', pattern: '3 quick pulses', pulses: ['short', 'short', 'short'] },
  floor: { meaning: 'Approaching elevator or stairs', pattern: 'A pulse every few seconds', pulses: ['short'], repeats: 3 },
}
