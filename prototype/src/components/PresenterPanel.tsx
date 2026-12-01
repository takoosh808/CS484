import { useEffect, useRef } from 'react'
import type { Action, LogEntry, Scenario, Step } from '../engine/types.ts'
import type { Sample } from '../latency.ts'
import { speechAvailable } from '../speech.ts'
import { FloorPlan } from './FloorPlan.tsx'
import { ResponseTimes } from './ResponseTimes.tsx'

const actors: Record<LogEntry['actor'], string> = { user: 'User', theia: 'THEIA', simulation: 'Simulation' }

interface Props {
  scenarios: Scenario[]
  scenario: Scenario
  step: Step
  atStart: boolean
  log: LogEntry[]
  speechOn: boolean
  onSelect: (id: string) => void
  onSpeechChange: (on: boolean) => void
  onAction: (action: Action) => void
  onReset: () => void
  samples: Sample[]
}

export function PresenterPanel(props: Props) {
  const { scenarios, scenario, step, log, speechOn } = props
  const logList = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const list = logList.current
    if (list) list.scrollTop = list.scrollHeight
  }, [log.length])

  return (
    <section className="panel" aria-labelledby="presenter-heading">
      <h2 id="presenter-heading">Simulation controls</h2>
      <p className="note">These are for the presenter. They are not part of the THEIA app.</p>

      <label htmlFor="scenario">Scenario</label>
      <select id="scenario" value={scenario.id} onChange={(e) => props.onSelect(e.target.value)}>
        {[
          { label: 'Phase I scenarios', list: scenarios.filter((s) => s.asIs) },
          { label: 'Phase II WRS tests', list: scenarios.filter((s) => s.wrsTest) },
          { label: 'More requirement demos', list: scenarios.filter((s) => s.demo) },
        ].map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.list.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      {/* Open when a scenario begins, then folds away so the controls stay in view. */}
      <details key={scenario.id} open={props.atStart}>
        {scenario.wrsTest ? (
          <>
            <summary>What this test checks</summary>
            <p>WRS scenario: {scenario.wrsTest.scenario}.</p>
            <p>
              <strong>Expected: {scenario.wrsTest.expected}.</strong>
            </p>
            <p>{scenario.wrsTest.howToRun}</p>
            <p className="note">Requirements: {scenario.wrsTest.requirements}</p>
          </>
        ) : scenario.demo ? (
          <>
            <summary>What this demo shows</summary>
            <p>{scenario.demo.howToRun}</p>
            <p className="note">Requirements: {scenario.demo.requirements}</p>
          </>
        ) : (
          scenario.asIs && (
            <>
              <summary>Before THEIA (as-is)</summary>
              <p>
                {scenario.asIs.user}. Goal: {scenario.asIs.goal}.
              </p>
              <ol className="story">
                {scenario.asIs.story.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </>
          )
        )}
      </details>

      <h3>Make something happen</h3>
      {step.events?.length ? (
        <div className="events">
          {step.events.map((event, index) => (
            <button
              key={`${event.label}-${event.to}`}
              type="button"
              onClick={() => props.onAction({ type: 'event', index })}
            >
              {event.label}
            </button>
          ))}
        </div>
      ) : (
        <p className="note">Nothing to simulate here. Use the phone to continue.</p>
      )}

      {step.map && <FloorPlan map={step.map} />}

      <label className="check">
        <input
          type="checkbox"
          checked={speechOn}
          disabled={!speechAvailable}
          onChange={(e) => props.onSpeechChange(e.target.checked)}
        />
        {speechAvailable ? 'Spoken output, THEIA’s voice (leave off with a screen reader)' : 'This browser cannot speak'}
      </label>
      <button type="button" onClick={props.onReset}>
        Reset demo
      </button>

      <ResponseTimes samples={props.samples} />

      <h3 id="activity-heading">Activity</h3>
      <ol className="log" ref={logList} tabIndex={0} aria-labelledby="activity-heading">
        {log.map((entry) => (
          <li key={entry.id}>
            <strong>{actors[entry.actor]}:</strong> {entry.text}
          </li>
        ))}
      </ol>
    </section>
  )
}
