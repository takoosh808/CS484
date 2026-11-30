import { haptics } from '../data/haptics.ts'
import type { HapticId } from '../engine/types.ts'

export function HapticCue({ id, enabled }: { id: HapticId; enabled: boolean }) {
  const { meaning, pattern, pulses, repeats } = haptics[id]
  return (
    <div className="haptic">
      <span className="haptic-pulses" aria-hidden="true">
        {pulses.map((length, i) => (
          <span
            key={i}
            className={`pulse pulse-${length} ${repeats ? 'pulse-recurring' : ''}`}
            style={{ animationDelay: `${i * 220}ms`, animationIterationCount: repeats }}
          />
        ))}
      </span>
      <p>
        {enabled ? 'Vibration (simulated): ' : 'Vibration is off. Would have been: '}
        {pattern.toLowerCase()}, meaning “{meaning.toLowerCase()}”.
      </p>
    </div>
  )
}
