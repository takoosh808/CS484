import { type FormEvent, useEffect, useRef } from 'react'
import { DISCLAIMER, HEALTH_DATA_NOTICE } from '../data/safety.ts'
import type { Preferences } from '../data/user.ts'
import type { Action, Status, Step, Utterance } from '../engine/types.ts'
import { Countdown } from './Countdown.tsx'
import { HapticCue } from './HapticCue.tsx'

const statusLabels: Record<Status, string> = {
  ready: 'Ready',
  confirm: 'Check and confirm',
  guiding: 'Guiding',
  paused: 'Guidance paused',
  arrived: 'Arrived',
}

interface Props {
  step: Step
  stepId: string
  atStart: boolean
  utterance: Utterance
  preferences: Preferences
  speechOn: boolean
  /** Changes when a button on the phone moves to a new step, so focus can follow. */
  focusToken: number
  onAction: (action: Action) => void
  /** Present only when the user has allowed voice input. */
  voice?: { listening: boolean; status: string; onTalk: () => void }
}

export function PhoneScreen({ step, stepId, atStart, utterance, preferences, speechOn, focusToken, onAction, voice }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)

  const body = useRef<HTMLDivElement>(null)

  // Choices sit side by side. Cancel and stop go on their own rows underneath.
  const choices = step.choices.map((choice, index) => ({ choice, index }))
  const options = choices.filter(({ choice }) => !choice.exit)
  const exits = choices.filter(({ choice }) => choice.exit)
  const first = options.length ? options[0] : exits[0]
  const primary = (
    choices.find(({ choice }) => choice.primary) ?? (first?.choice.primary === false ? undefined : first)
  )?.choice
  const threeAcross = options.length === 3 && options.every(({ choice }) => choice.label.length <= 9)

  const button = ({ choice, index }: (typeof choices)[number]) => (
    <button
      key={`${choice.label}-${choice.to}`}
      type="button"
      className={choice === primary ? 'primary' : 'secondary'}
      onClick={() => onAction({ type: 'choose', index })}
    >
      {choice.label}
    </button>
  )

  // A new step starts at the top of the phone screen.
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0
  }, [stepId])

  useEffect(() => {
    if (focusToken > 0) heading.current?.focus()
  }, [focusToken])

  function say(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    onAction({ type: 'command', text: String(new FormData(form).get('command') ?? '') })
    form.reset()
  }

  return (
    <div className="phone" id="phone" tabIndex={-1}>
      <section
        // Screens with many buttons or enlarged text use tighter spacing.
        className={`screen ${step.choices.length >= 4 || preferences.textScale > 1 ? 'dense' : ''}`}
        aria-label="THEIA phone app"
        style={{ fontSize: `${preferences.textScale}rem` }}
      >
        <div className={`tactile tactile-${step.status}`}>
          <p>
            {statusLabels[step.status]}
            <span className="sim">{step.simulated ? `Simulated ${step.simulated}` : 'Simulation mode'}</span>
          </p>
        </div>

        <div className="screen-body" ref={body}>
          <h2 ref={heading} tabIndex={-1}>
            {step.title}
          </h2>
          {step.detail && <p className="detail">{step.detail}</p>}
          {step.timeout && <Countdown key={stepId} seconds={step.timeout.seconds} />}

          {/* With spoken output on, a screen reader announcement would talk over it. */}
          <div className="caption" aria-live={speechOn ? 'off' : 'polite'} aria-atomic="true">
            <p className="caption-name">THEIA says</p>
            <p key={utterance.id}>{utterance.text}</p>
          </div>

          {utterance.haptic && (
            <HapticCue key={utterance.id} id={utterance.haptic} level={preferences.vibration} />
          )}

          {atStart && (
            <details className="notice" key={stepId}>
              <summary>Safety and health data notice</summary>
              <p>{DISCLAIMER}</p>
              <p>{HEALTH_DATA_NOTICE}</p>
            </details>
          )}
        </div>

        <div className="controls">
          {options.length > 0 && (
            <div className={`options ${threeAcross ? 'three' : ''}`}>{options.map(button)}</div>
          )}
          {exits.map(button)}
          <button type="button" className="secondary" onClick={() => onAction({ type: 'repeat' })}>
            Repeat
          </button>
          <form onSubmit={say}>
            <label htmlFor="command">Type what you would say</label>
            {voice && (
              <p className="voice-status" role="status">
                {voice.status}
              </p>
            )}
            <div className={`command-row ${voice ? 'with-talk' : ''}`}>
              <input id="command" name="command" autoComplete="off" spellCheck={false} />
              <button type="submit" className="secondary">
                Say
              </button>
              {voice && (
                <button type="button" className="secondary" onClick={voice.onTalk}>
                  {voice.listening ? 'Stop mic' : 'Talk'}
                </button>
              )}
            </div>
          </form>
        </div>
      </section>
    </div>
  )
}
