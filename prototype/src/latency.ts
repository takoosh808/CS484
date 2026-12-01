/** The test harness for Phase II WRS NFR-13: response times, with how and where they were measured. */

export interface Sample {
  category: 'guidance' | 'alert'
  channel: 'screen' | 'speech'
  ms: number
}

export interface SummaryRow {
  category: Sample['category']
  channel: Sample['channel']
  count: number
  median: number
  p95: number
  max: number
}

export const METHOD =
  'Time from a simulated event, button, command or timeout to (screen) the second animation frame after the new message is shown, and (speech) the moment the browser reports that speech started. Backend requests are not included.'

export const PASS_CRITERIA = 'None set. Numeric limits need team approval (WRS NFR-13).'

/** The smallest value that at least the given share of the sorted values do not exceed. */
const percentile = (sorted: number[], share: number) => sorted[Math.max(0, Math.ceil(share * sorted.length) - 1)]

const round = (ms: number) => Math.round(ms * 10) / 10

export function summarize(samples: Sample[]): SummaryRow[] {
  const rows: SummaryRow[] = []
  for (const category of ['guidance', 'alert'] as const) {
    for (const channel of ['screen', 'speech'] as const) {
      const sorted = samples
        .filter((s) => s.category === category && s.channel === channel)
        .map((s) => s.ms)
        .sort((a, b) => a - b)
      if (!sorted.length) continue
      rows.push({
        category,
        channel,
        count: sorted.length,
        median: round(percentile(sorted, 0.5)),
        p95: round(percentile(sorted, 0.95)),
        max: round(sorted.at(-1)!),
      })
    }
  }
  return rows
}

export function report(samples: Sample[]) {
  return {
    measuredAt: new Date().toISOString(),
    environment: {
      browser: navigator.userAgent,
      window: `${window.innerWidth}x${window.innerHeight}`,
      processors: navigator.hardwareConcurrency,
    },
    method: METHOD,
    passCriteria: PASS_CRITERIA,
    summary: summarize(samples),
    samples,
  }
}
