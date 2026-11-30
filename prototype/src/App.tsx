import { useEffect, useRef, useState } from 'react'
import { defaultUser, type User } from './data/user.ts'
import { getUser, resetUser } from './api.ts'
import { AssumptionsPanel } from './components/AssumptionsPanel.tsx'
import { PhoneScreen } from './components/PhoneScreen.tsx'
import { PresenterPanel } from './components/PresenterPanel.tsx'
import { scenarios } from './data/scenarios/index.ts'
import { createSession, getStep, transition } from './engine/engine.ts'
import type { Action, Scenario } from './engine/types.ts'
import { speak, stopSpeaking } from './speech.ts'

type Backend = 'loading' | 'connected' | 'unreachable'

const start = (scenario: Scenario, utteranceId?: number) => ({
  scenario,
  session: createSession(scenario, utteranceId),
})

export function App() {
  const [flow, setFlow] = useState(() => start(scenarios[0]))
  const [user, setUser] = useState<User>(defaultUser)
  const [backend, setBackend] = useState<Backend>('loading')
  const [speechOn, setSpeechOn] = useState(true)
  const [focusToken, setFocusToken] = useState(0)
  const spoken = useRef(0)

  const { scenario, session } = flow
  const step = getStep(scenario, session.stepId)
  const { volume, speechRate } = user.preferences

  useEffect(() => {
    getUser().then(
      (saved) => {
        setUser(saved)
        setBackend('connected')
      },
      () => setBackend('unreachable'),
    )
  }, [])

  useEffect(() => {
    if (!speechOn) {
      stopSpeaking()
      return
    }
    // Speak each utterance once. Changing a setting must not replay an old instruction.
    if (spoken.current === session.utterance.id) return
    spoken.current = session.utterance.id
    speak(session.utterance.text, { volume, rate: speechRate })
  }, [session.utterance, speechOn, volume, speechRate])

  function act(action: Action) {
    setFlow((current) => ({ ...current, session: transition(current.scenario, current.session, action) }))
  }

  function actFromPhone(action: Action) {
    act(action)
    if (action.type === 'choose') setFocusToken((token) => token + 1)
  }

  function restart(next: Scenario) {
    setFlow((current) => start(next, current.session.utterance.id + 1))
  }

  function reset() {
    restart(scenario)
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
          utterance={session.utterance}
          preferences={user.preferences}
          speechOn={speechOn}
          focusToken={focusToken}
          onAction={actFromPhone}
        />
        <PresenterPanel
          scenarios={scenarios}
          scenario={scenario}
          step={step}
          log={session.log}
          speechOn={speechOn}
          onSelect={(id) => restart(scenarios.find((s) => s.id === id)!)}
          onSpeechChange={setSpeechOn}
          onAction={act}
          onReset={reset}
        />
        <AssumptionsPanel step={step} />
      </main>
    </>
  )
}
