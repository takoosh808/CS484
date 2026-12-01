import { useEffect, useState } from 'react'

/** Shows the time left. The app owns the real timer; this only displays it. */
export function Countdown({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds)

  useEffect(() => {
    const ends = Date.now() + seconds * 1000
    const tick = setInterval(() => setLeft(Math.max(0, Math.ceil((ends - Date.now()) / 1000))), 250)
    return () => clearInterval(tick)
  }, [seconds])

  // Not a live region: announcing every second would drown out the question.
  return <p className="countdown">{left} seconds left to answer</p>
}
