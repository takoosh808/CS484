import { useState } from 'react'
import { assumptionById, assumptions } from '../data/assumptions.ts'
import type { Step } from '../engine/types.ts'

export function AssumptionsPanel({ step }: { step: Step }) {
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? assumptions : step.assumptions.map((id) => assumptionById.get(id)!)

  return (
    <section className="panel" aria-labelledby="assumptions-heading">
      <h2 id="assumptions-heading">Assumptions</h2>
      <div className="toggle" role="group" aria-label="Which assumptions to show">
        <button type="button" aria-pressed={!showAll} onClick={() => setShowAll(false)}>
          This step ({step.assumptions.length})
        </button>
        <button type="button" aria-pressed={showAll} onClick={() => setShowAll(true)}>
          All ({assumptions.length})
        </button>
      </div>

      <ul className="assumptions">
        {shown.map((a) => (
          <li key={a.id}>
            <p className={`kind kind-${a.kind.split(' ')[0].toLowerCase()}`}>
              {a.kind} <span>{a.id}</span>
            </p>
            <p className="statement">{a.statement}</p>
            <p>Why: {a.why}</p>
            <p className="note">Source: {a.source}</p>
          </li>
        ))}
      </ul>

      {!showAll && <p className="note">Requirements shown by this step: {step.requirements.join(', ')}</p>}
    </section>
  )
}
