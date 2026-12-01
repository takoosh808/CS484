import { METHOD, PASS_CRITERIA, report, type Sample, summarize } from '../latency.ts'

export function ResponseTimes({ samples }: { samples: Sample[] }) {
  const rows = summarize(samples)

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(report(samples), null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'theia-response-times.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <details className="times">
      <summary>Response times (test harness)</summary>
      {rows.length ? (
        <table>
          <thead>
            <tr>
              <th scope="col">Type</th>
              <th scope="col">Count</th>
              <th scope="col">Median ms</th>
              <th scope="col">95th ms</th>
              <th scope="col">Max ms</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.category}-${r.channel}`}>
                <th scope="row">
                  {r.category}, {r.channel}
                </th>
                <td>{r.count}</td>
                <td>{r.median}</td>
                <td>{r.p95}</td>
                <td>{r.max}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="note">No measurements yet. Use the phone or trigger an event.</p>
      )}
      <p className="note">{METHOD}</p>
      <p className="note">Pass limit: {PASS_CRITERIA}</p>
      <button type="button" onClick={download} disabled={!samples.length}>
        Download results
      </button>
    </details>
  )
}
