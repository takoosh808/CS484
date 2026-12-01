/*
  Real status of this computer's camera, microphone, motion sensor and network.
  This is separate from the simulation: simulated obstacles and falls never use it.
*/

export type SensorState =
  | 'not checked'
  | 'checking'
  | 'available'
  | 'permission denied'
  | 'not detected'
  | 'temporarily unavailable'
  | 'not supported'

export interface SensorReport {
  camera: SensorState
  microphone: SensorState
  motion: SensorState
}

export const unchecked: SensorReport = { camera: 'not checked', microphone: 'not checked', motion: 'not checked' }

/** Turns the name of a getUserMedia error into the status THEIA reports (WRS FR-10). */
export function mediaErrorState(name: string): SensorState {
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'permission denied'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'not detected'
    default:
      // Typically the device is in use by another program, or it failed to start.
      return 'temporarily unavailable'
  }
}

type MotionReading = { accelerationIncludingGravity?: { x: number | null } | null; rotationRate?: { alpha: number | null } | null }

/** Some browsers send motion events with no values, which means there is no sensor to read. */
export const hasMotionData = (event: MotionReading) =>
  event.accelerationIncludingGravity?.x != null || event.rotationRate?.alpha != null

/** Waits briefly for a real motion reading. A computer without a sensor sends none. */
export function checkMotion(target: Window, waitMs = 2000): Promise<SensorState> {
  if (!('DeviceMotionEvent' in target)) return Promise.resolve('not supported')
  return new Promise((resolve) => {
    const finish = (state: SensorState) => {
      clearTimeout(timer)
      target.removeEventListener('devicemotion', listen)
      resolve(state)
    }
    const listen = (event: Event) => {
      if (hasMotionData(event as unknown as MotionReading)) finish('available')
    }
    const timer = setTimeout(() => finish('not detected'), waitMs)
    target.addEventListener('devicemotion', listen)
  })
}

/** Explains a motion result that could otherwise look like a fault. */
export function motionNote(motion: SensorState): string {
  switch (motion) {
    case 'checking':
      return 'Waiting up to 2 seconds for a motion reading.'
    case 'not detected':
    case 'not supported':
      return 'The check ran, but this browser gave no motion readings. Many laptops have no motion sensor, and a browser setting can also block one. The app cannot tell which. THEIA reports motion sensing as unavailable.'
    default:
      return ''
  }
}

/** What THEIA says when asked for "sensor status". Only checked results are claimed. */
export function describeSensors({ camera, microphone, motion }: SensorReport): string {
  const motionWords = motion === 'not detected' ? 'no motion data' : motion
  return `On this computer: camera ${camera}, microphone ${microphone}, motion sensor ${motionWords}. Obstacles and falls in this prototype are still simulated.`
}
