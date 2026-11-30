export const speechAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window

export function stopSpeaking() {
  if (speechAvailable) window.speechSynthesis.cancel()
}

export function speak(text: string, options: { volume: number; rate: number }) {
  if (!speechAvailable) return
  stopSpeaking() // A new instruction replaces the old one. Stale directions must not keep playing.
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.volume = options.volume
  utterance.rate = options.rate
  utterance.lang = 'en-US'
  window.speechSynthesis.speak(utterance)
}
