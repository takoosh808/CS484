import { type FormEvent, useEffect, useRef } from 'react'
import type { Preferences } from '../data/user.ts'
import type { Action, Status, Step, Utterance } from '../engine/types.ts'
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
  utterance: Utterance
  preferences: Preferences
  speechOn: boolean
  /** Changes when a button on the phone moves to a new step, so focus can follow. */
  focusToken: number
  onAction: (action: Action) => void
}

export function PhoneScreen({ step, utterance, preferences, speechOn, focusToken, onAction }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)

  const screen = useRef<HTMLElement>(null)

  // A new step starts at the top of the phone screen.
  useEffect(() => {
    if (screen.current) screen.current.scrollTop = 0
  }, [step])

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
      <section ref={screen} className="screen" aria-label="THEIA phone app" style={{ fontSize: `${preferences.textScale}rem` }}>
        <div className={`tactile tactile-${step.status}`}>
          <p>{statusLabels[step.status]}</p>
        </div>

        <div className="screen-body">
          <h2 ref={heading} tabIndex={-1}>
            {step.title}
          </h2>
          {step.detail && <p className="detail">{step.detail}</p>}

          {/* With spoken output on, a screen reader announcement would talk over it. */}
          <div className="caption" aria-live={speechOn ? 'off' : 'polite'} aria-atomic="true">
            <p className="caption-name">THEIA says</p>
            <p key={utterance.id}>{utterance.text}</p>
          </div>

          {utterance.haptic && (
            <HapticCue key={utterance.id} id={utterance.haptic} enabled={preferences.vibration !== 'off'} />
          )}
        </div>

        <div className="controls">
          {/* The first choice gets a full row. The rest share rows to keep every action in view. */}
          <div className="actions">
            {step.choices.map((choice, index) => (
            <button
              key={`${choice.label}-${choice.to}`}
              type="button"
              className={index === 0 ? 'primary' : 'secondary'}
              onClick={() => onAction({ type: 'choose', index })}
            >
              {choice.label}
            </button>
          ))}
            <button type="button" className="secondary" onClick={() => onAction({ type: 'repeat' })}>
              Repeat
            </button>
          </div>
          <form onSubmit={say}>
            <label htmlFor="command">Type what you would say</label>
            <div className="command-row">
              <input id="command" name="command" autoComplete="off" spellCheck={false} />
              <button type="submit" className="secondary">
                Say
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  )
}
