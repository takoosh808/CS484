import { useEffect, useRef, useState } from 'react'
import { checkMotion, mediaErrorState, motionNote, type SensorReport, type SensorState } from '../sensors.ts'
import { voiceSupported } from '../voice.ts'

interface Props {
  report: SensorReport
  onReport: (patch: Partial<SensorReport>) => void
  voiceOn: boolean
  onVoiceChange: (on: boolean) => void
  handsFree: boolean
  onHandsFreeChange: (on: boolean) => void
}

const stop = (stream: MediaStream | null) => stream?.getTracks().forEach((track) => track.stop())

/** Opens one device. The caller owns the stream and must stop it. */
async function open(constraints: MediaStreamConstraints): Promise<[MediaStream | null, SensorState]> {
  if (!navigator.mediaDevices?.getUserMedia) return [null, 'not supported']
  try {
    return [await navigator.mediaDevices.getUserMedia(constraints), 'available']
  } catch (error) {
    return [null, mediaErrorState((error as Error).name)]
  }
}

/**
 * Starts and stops one camera or microphone. A request that finishes after the user
 * pressed Stop, or after the panel has gone, is closed straight away.
 */
function useDevice(kind: 'audio' | 'video', onState: (state: SensorState) => void) {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const attempt = useRef(0)
  const held = useRef<MediaStream | null>(null)

  function release() {
    attempt.current++
    stop(held.current)
    held.current = null
    setStream(null)
  }

  async function start() {
    release()
    const mine = attempt.current
    onState('checking')
    const [opened, state] = await open({ [kind]: true })
    if (mine !== attempt.current) {
      stop(opened)
      return
    }
    held.current = opened
    setStream(opened)
    onState(state)
    // Unplugged, or permission withdrawn, while in use.
    opened?.getTracks()[0]?.addEventListener('ended', () => {
      release()
      onState('temporarily unavailable')
    })
  }

  useEffect(
    () => () => {
      attempt.current++
      stop(held.current)
    },
    [],
  )

  return { stream, start, release }
}

function CameraPreview({ stream }: { stream: MediaStream }) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (video.current) video.current.srcObject = stream
  }, [stream])
  return <video ref={video} className="preview" autoPlay muted playsInline aria-label="Live camera preview" />
}

function SoundLevel({ stream }: { stream: MediaStream }) {
  const [level, setLevel] = useState(0)

  useEffect(() => {
    const audio = new AudioContext()
    const analyser = audio.createAnalyser()
    audio.createMediaStreamSource(stream).connect(analyser)
    void audio.resume()
    const wave = new Uint8Array(analyser.fftSize)
    // Loudness only: the samples are read, measured and thrown away.
    const timer = setInterval(() => {
      analyser.getByteTimeDomainData(wave)
      const power = wave.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / wave.length
      setLevel(Math.min(100, Math.round(Math.sqrt(power) * 300)))
    }, 100)
    return () => {
      clearInterval(timer)
      void audio.close()
    }
  }, [stream])

  return (
    <label className="level">
      Sound level
      <meter min={0} max={100} value={level} />
    </label>
  )
}

export function SensorPanel({ report, onReport, voiceOn, onVoiceChange, handsFree, onHandsFreeChange }: Props) {
  const camera = useDevice('video', (state) => onReport({ camera: state }))
  const microphone = useDevice('audio', (state) => onReport({ microphone: state }))
  const [online, setOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  async function testMotion() {
    onReport({ motion: 'checking' })
    onReport({ motion: await checkMotion(window) })
  }

  return (
    <section className="panel" aria-labelledby="sensors-heading">
      <h2 id="sensors-heading">This computer’s sensors</h2>
      <p className="note">
        Real readings from this computer, not part of the simulation. Nothing is checked until you ask, and nothing is
        recorded or uploaded by these checks.
      </p>

      <dl className="sensors" aria-live="polite">
        <div>
          <dt>Camera</dt>
          <dd data-sensor="camera">{report.camera}</dd>
        </div>
        <div>
          <dt>Microphone</dt>
          <dd data-sensor="microphone">{report.microphone}</dd>
        </div>
        <div>
          <dt>Motion sensor</dt>
          <dd data-sensor="motion">{report.motion === 'not detected' ? 'no motion data' : report.motion}</dd>
        </div>
        <div>
          <dt>Browser network status</dt>
          <dd data-sensor="network">{online ? 'online (internet not guaranteed)' : 'offline'}</dd>
        </div>
      </dl>
      {motionNote(report.motion) && (
        <p className="note" role="status" data-motion-note>
          {motionNote(report.motion)}
        </p>
      )}

      <div className="sensor-buttons">
        {camera.stream ? (
          <button type="button" onClick={camera.release}>
            Stop camera
          </button>
        ) : (
          <button type="button" onClick={() => void camera.start()}>
            Start camera preview
          </button>
        )}
        {microphone.stream ? (
          <button type="button" onClick={microphone.release}>
            Stop microphone
          </button>
        ) : (
          <button type="button" onClick={() => void microphone.start()}>
            Check microphone
          </button>
        )}
        <button type="button" onClick={() => void testMotion()}>
          Check motion sensor
        </button>
      </div>

      {camera.stream && (
        <>
          <CameraPreview stream={camera.stream} />
          <p className="note">A preview only. It does not detect obstacles.</p>
        </>
      )}
      {microphone.stream && <SoundLevel stream={microphone.stream} />}

      <label className="check">
        <input
          type="checkbox"
          checked={voiceOn}
          disabled={!voiceSupported()}
          onChange={(e) => onVoiceChange(e.target.checked)}
        />
        {voiceSupported() ? 'Allow voice input (adds a Talk button)' : 'This browser has no voice input'}
      </label>
      {voiceOn && (
        <label className="check">
          <input type="checkbox" checked={handsFree} onChange={(e) => onHandsFreeChange(e.target.checked)} />
          Hands-free listening (headphones recommended)
        </label>
      )}
      <p className="note">
        Voice input uses the browser’s speech recognition, which may send your audio to an online service and need the
        internet. Type <strong>sensor status</strong> on the phone to hear these results.
      </p>
    </section>
  )
}
