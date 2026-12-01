import { useEffect, useRef, useState } from 'react'
import { defaultUser, type User } from './data/user.ts'
import {
  deleteTrips,
  forgetPlaces,
  getUser,
  importSchedule,
  recordTrip,
  resetUser,
  savePlace,
  savePreferences,
} from './api.ts'
import { AssumptionsPanel } from './components/AssumptionsPanel.tsx'
import { PhoneScreen } from './components/PhoneScreen.tsx'
import { PresenterPanel } from './components/PresenterPanel.tsx'
import { SensorPanel } from './components/SensorPanel.tsx'
import { SAMPLE_SCHEDULE, suggestNext } from './data/routine.ts'
import { scenarios } from './data/scenarios/index.ts'
import {
  canRemind,
  contextFor,
  createSession,
  getStep,
  isCommand,
  normalize,
  saysAloud,
  transition,
} from './engine/engine.ts'
import type { Action, BackendRequest, Outcome, Scenario, UserData } from './engine/types.ts'
import type { Sample } from './latency.ts'
import { describeSensors, type SensorReport, unchecked } from './sensors.ts'
import { isSpeaking, speak, stopSpeaking } from './speech.ts'
import { PAUSE_PHRASES, useVoice } from './voice.ts'

type Backend = 'loading' | 'connected' | 'unreachable'

const start = (scenario: Scenario, utteranceId?: number, data?: UserData) => ({
  scenario,
  session: createSession(scenario, utteranceId, data),
})

/** How long a walking instruction waits before it is repeated, with standard repeats. */
const REMIND_SECONDS = 10

const dataOf = (user: User): UserData => ({
  preferences: user.preferences,
  trips: user.trips.length,
  schedule: user.schedule.length,
  suggestion: suggestNext(user),
  places: user.places,
})

/** Sends a step's request to the backend and reports how it ended, with the user it returned. */
async function perform(request: BackendRequest, draft: User['preferences']): Promise<[Outcome, User]> {
  switch (request.kind) {
    case 'savePreferences':
      return ['ok', await savePreferences(draft)]
    case 'deleteTrips':
      return ['ok', await deleteTrips()]
    case 'savePlace':
      return ['ok', await savePlace(request.destination!)]
    case 'forgetPlaces':
      return ['ok', await forgetPlaces()]
    case 'importSchedule': {
      const { imported, user } = await importSchedule(SAMPLE_SCHEDULE)
      return [imported ? 'ok' : 'skipped', user]
    }
    case 'recordTrip': {
      const { recorded, user } = await recordTrip(request.destination!)
      return [recorded ? 'ok' : 'skipped', user]
    }
  }
}

export function App() {
  const [flow, setFlow] = useState(() => start(scenarios[0]))
  const [user, setUser] = useState<User>(defaultUser)
  const [backend, setBackend] = useState<Backend>('loading')
  // Off at first, so a screen reader announces messages instead of competing with THEIA's voice.
  const [speechOn, setSpeechOn] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [focusToken, setFocusToken] = useState(0)
  const spoken = useRef(0)
  const [samples, setSamples] = useState<Sample[]>([])
  const [sensors, setSensors] = useState<SensorReport>(unchecked)
  const [voiceOn, setVoiceOn] = useState(false)
  const [handsFree, setHandsFree] = useState(false)
  const [micPaused, setMicPaused] = useState(false)
  const voice = useVoice()
  /** When the input that led to the next message arrived, for the NFR-13 harness. */
  const inputAt = useRef<number | null>(null)
  const measured = useRef(0)

  const { scenario, session } = flow
  const anyChecked = Object.values(sensors).some((state) => state !== 'not checked' && state !== 'checking')
  const data: UserData = { ...dataOf(user), sensorReport: anyChecked ? describeSensors(sensors) : undefined }
  const context = contextFor(session, data)
  const step = getStep(scenario, session.stepId, context)
  // A preview is heard and shown with the proposed settings. Everything else uses the saved ones.
  const active = step.previewDraft ? context.draft : user.preferences
  const { volume, speechRate } = active
  const pending = step.request?.kind
  const waitSeconds = step.timeout?.seconds

  useEffect(() => {
    getUser().then(
      (saved) => {
        setUser(saved)
        setBackend('connected')
      },
      () => setBackend('unreachable'),
    )
  }, [])

  // A new message ends listening: the microphone must not hear THEIA, or answer an older screen.
  const cancelVoice = voice.cancel
  useEffect(() => cancelVoice, [session.utterance, cancelVoice])

  useEffect(() => {
    // Measure only messages caused by an input, once each.
    const started = measured.current === session.utterance.id ? null : inputAt.current
    measured.current = session.utterance.id
    inputAt.current = null
    const category = step.simulated ? 'alert' : 'guidance'
    const record = (channel: Sample['channel']) => {
      const ms = performance.now() - started!
      setSamples((all) => [...all, { category, channel, ms }])
    }
    if (started !== null) requestAnimationFrame(() => requestAnimationFrame(() => record('screen')))

    if (!speechOn) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    // Speak each utterance once. Changing a setting must not replay an old instruction.
    if (spoken.current === session.utterance.id) return
    spoken.current = session.utterance.id
    if (!saysAloud(active, session.utterance)) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    setSpeaking(true)
    speak(session.utterance.text, {
      volume,
      rate: speechRate,
      onStart: started === null ? undefined : () => record('speech'),
    })
  }, [session.utterance, speechOn, volume, speechRate])

  // Checked on a timer because browsers do not reliably report when speech ends.
  useEffect(() => {
    if (!speaking) return
    cancelVoice()
    const timer = setInterval(() => {
      if (!isSpeaking()) setSpeaking(false)
    }, 300)
    return () => clearInterval(timer)
  }, [speaking, cancelVoice])

  // Hands-free: listen again after each message, but never while THEIA is talking.
  const handsFreeActive = voiceOn && handsFree && !micPaused && !speaking && !pending
  useEffect(() => {
    if (!handsFreeActive || voice.listening) return
    // The short wait keeps the end of a spoken message out of the microphone.
    const timer = setTimeout(listenHandsFree, 600)
    return () => clearTimeout(timer)
  }, [handsFreeActive, voice.listening, session.utterance])

  // With standard repeats, say a walking instruction once more if the user is still on it.
  // A push-to-talk attempt delays the repeat. Hands-free listening must not block it for good.
  const remind =
    user.preferences.repetition === 'standard' && canRemind(step) && !(voice.listening && !handsFree)
  useEffect(() => {
    if (!remind) return
    const stepId = session.stepId
    const timer = setTimeout(() => {
      inputAt.current = null
      setFlow((current) => ({ ...current, session: transition(current.scenario, current.session, { type: 'remind', stepId }, data) }))
    }, REMIND_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [scenario.id, session.stepId, remind])

  // Reaching a room adds it to the routine history only if the user turned tracking on.
  const visit = step.visit
  useEffect(() => {
    if (!visit || !user.preferences.trackRoutines) return
    recordTrip(visit).then(
      ({ user: stored }) => setUser(stored),
      () => setBackend('unreachable'),
    )
  }, [scenario.id, session.stepId, visit])

  function act(action: Action, latest = data) {
    // A backend answer is not an input, so it is not timed.
    inputAt.current = action.type === 'requestResult' ? null : performance.now()
    setFlow((current) => ({ ...current, session: transition(current.scenario, current.session, action, latest) }))
  }

  useEffect(() => {
    if (!step.request) return
    perform(step.request, context.draft).then(
      ([outcome, stored]) => {
        setUser(stored)
        setBackend('connected')
        act({ type: 'requestResult', outcome }, dataOf(stored))
      },
      () => act({ type: 'requestResult', outcome: 'failed' }),
    )
    // Runs once each time such a step is entered. The engine ignores a result that arrives too late.
  }, [pending, session.stepId])

  // Leaving the step for any reason cancels its countdown. Repeating the message does not restart it.
  useEffect(() => {
    if (!waitSeconds) return
    const stepId = session.stepId
    const timer = setTimeout(() => act({ type: 'timeout', stepId }), waitSeconds * 1000)
    return () => clearTimeout(timer)
  }, [scenario.id, session.stepId, waitSeconds])

  function listenHandsFree() {
    voice.start(
      (text) => {
        if (PAUSE_PHRASES.includes(normalize(text))) setMicPaused(true)
        // Other talk, including a screen reader, must not move the user or start a reply.
        else if (isCommand(scenario, step, text)) actFromPhone({ type: 'command', text, source: 'voice' })
        else voice.ignore(text)
      },
      { quiet: true, onFail: () => setMicPaused(true) },
    )
  }

  function talk() {
    if (handsFree) {
      voice.cancel()
      voice.clear()
      setMicPaused(!micPaused)
      return
    }
    if (voice.listening) {
      voice.cancel()
      voice.clear()
      return
    }
    stopSpeaking()
    setSpeaking(false)
    voice.start((text) => actFromPhone({ type: 'command', text, source: 'voice' }))
  }

  function changeHandsFree(on: boolean) {
    setHandsFree(on)
    setMicPaused(false)
    voice.cancel()
    voice.clear()
  }

  function changeVoice(on: boolean) {
    setVoiceOn(on)
    setHandsFree(false)
    setMicPaused(false)
    voice.cancel()
    voice.clear()
  }

  function actFromPhone(action: Action) {
    if (action.type !== 'command' || action.source !== 'voice') voice.clear()
    act(action)
    // Follow a button to a new screen. Adjusting a value keeps focus on the button just used.
    if (action.type === 'choose' && step.choices[action.index]?.to !== session.stepId) {
      setFocusToken((token) => token + 1)
    }
  }

  function restart(next: Scenario, latest = data) {
    setFlow((current) => start(next, current.session.utterance.id + 1, latest))
  }

  function reset() {
    changeVoice(false)
    restart(scenario, dataOf(defaultUser()))
    resetUser().then(
      (fresh) => {
        setUser(fresh)
        setBackend('connected')
      },
      () => setBackend('unreachable'),
    )
  }

  return (
    <>
      <a className="skip" href="#phone">
        Skip to the phone
      </a>
      <header>
        <h1>THEIA prototype simulator</h1>
        <p>Everything here is simulated. Do not use it to navigate.</p>
        <p role="status">
          {backend === 'connected' && `Signed in as ${user.name}`}
          {backend === 'loading' && 'Loading the test user…'}
          {backend === 'unreachable' && 'Server not reachable. Using default settings; nothing will be saved.'}
        </p>
      </header>
      <main>
        <PhoneScreen
          step={step}
          stepId={session.stepId}
          // The limits are offered when a scenario begins and whenever help is opened (WRS OP-21).
          showNotice={session.stepId === scenario.start || session.stepId === 'help' || session.stepId === 'offHelp'}
          utterance={session.utterance}
          preferences={active.guidanceMode === 'audio' ? { ...active, vibration: 'off' } : active}
          speechOn={speechOn}
          focusToken={focusToken}
          onAction={actFromPhone}
          voice={
            voiceOn
              ? {
                  button: handsFree ? (micPaused ? 'Resume mic' : 'Pause mic') : voice.listening ? 'Stop mic' : 'Talk',
                  status: voice.status || (handsFree ? `Hands-free is ${micPaused ? 'paused' : 'on'}.` : ''),
                  onTalk: talk,
                }
              : undefined
          }
        />
        <PresenterPanel
          scenarios={scenarios}
          scenario={scenario}
          step={step}
          atStart={session.stepId === scenario.start}
          log={session.log}
          speechOn={speechOn}
          onSelect={(id) => restart(scenarios.find((s) => s.id === id)!)}
          onSpeechChange={setSpeechOn}
          onAction={act}
          onReset={reset}
          samples={samples}
        />
        <div className="side">
          <AssumptionsPanel step={step} />
          <SensorPanel
            report={sensors}
            onReport={(patch) => setSensors((current) => ({ ...current, ...patch }))}
            voiceOn={voiceOn}
            onVoiceChange={changeVoice}
            handsFree={handsFree}
            onHandsFreeChange={changeHandsFree}
          />
        </div>
      </main>
    </>
  )
}
