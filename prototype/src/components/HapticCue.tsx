import { haptics } from '../data/haptics.ts'
import type { Preferences } from '../data/user.ts'
import type { HapticId } from '../engine/types.ts'

export function HapticCue({ id, level }: { id: HapticId; level: Preferences['vibration'] }) {
  const { meaning, pattern, pulses, repeats } = haptics[id]
  return (
    <div className="haptic">
      <span className={`haptic-pulses haptic-${level}`} aria-hidden="true">
        {pulses.map((length, i) => (
          <span
            key={i}
            className={`pulse pulse-${length} ${repeats ? 'pulse-recurring' : ''}`}
            style={{ animationDelay: `${i * 220}ms`, animationIterationCount: repeats }}
          />
        ))}
      </span>
      <p>
        {level === 'off' ? 'Vibration is off. Would have been: ' : `Vibration (simulated, ${level}): `}
        {pattern.toLowerCase()}, meaning “{meaning.toLowerCase()}”.
      </p>
    </div>
  )
}
