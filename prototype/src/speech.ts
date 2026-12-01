export const speechAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window

export function stopSpeaking() {
  if (speechAvailable) window.speechSynthesis.cancel()
}

/** True while THEIA's voice is talking or waiting to talk. */
export const isSpeaking = () => speechAvailable && (window.speechSynthesis.speaking || window.speechSynthesis.pending)

export function speak(text: string, options: { volume: number; rate: number; onStart?: () => void }) {
  if (!speechAvailable) return
  stopSpeaking() // A new instruction replaces the old one. Stale directions must not keep playing.
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.volume = options.volume
  utterance.rate = options.rate
  utterance.lang = 'en-US'
  utterance.onstart = options.onStart ?? null
  window.speechSynthesis.speak(utterance)
}
