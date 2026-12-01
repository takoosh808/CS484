/* Optional push-to-talk voice input, using the browser's own speech recognition. */
import { useCallback, useEffect, useRef, useState } from 'react'

/** The parts of the Web Speech API used here. */
interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}

function recognitionClass(): (new () => Recognition) | undefined {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as Record<string, new () => Recognition>
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export const voiceSupported = () => recognitionClass() !== undefined

export function voiceErrorMessage(error: string): string {
  const messages: Record<string, string> = {
    'not-allowed': 'Microphone permission was denied.',
    'service-not-allowed': 'This browser does not allow its speech service here.',
    'audio-capture': 'No working microphone was found.',
    network: 'The speech service could not be reached.',
    'no-speech': 'I did not hear anything.',
    'language-not-supported': 'This language is not supported.',
  }
  return `${messages[error] ?? 'Voice input stopped working.'} You can type instead.`
}

/** Listens for one phrase each time the user presses Talk. */
export function useVoice() {
  const [listening, setListening] = useState(false)
  const [status, setStatus] = useState('')
  const current = useRef<Recognition | null>(null)

  /** Stops listening and discards anything not yet delivered. */
  const cancel = useCallback(() => {
    const recognition = current.current
    current.current = null
    recognition?.abort()
    setListening(false)
    setStatus((text) => (text === 'Listening…' ? '' : text))
  }, [])

  const start = useCallback(
    (deliver: (transcript: string) => void) => {
      const Class = recognitionClass()
      if (!Class) {
        setStatus('This browser has no voice input. You can type instead.')
        return
      }
      cancel()
      const recognition = new Class()
      recognition.lang = 'en-US'
      recognition.continuous = false
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      // Every handler checks that this is still the live attempt, so a cancelled one cannot act.
      const live = () => current.current === recognition
      recognition.onresult = (event) => {
        if (!live()) return
        const transcript = event.results[0]?.[0]?.transcript.trim()
        if (!transcript) return
        current.current = null
        setListening(false)
        setStatus(`Heard: “${transcript}”`)
        deliver(transcript)
      }
      recognition.onerror = (event) => {
        if (live()) setStatus(voiceErrorMessage(event.error))
      }
      recognition.onend = () => {
        if (!live()) return
        current.current = null
        setListening(false)
        setStatus((text) => (text === 'Listening…' ? 'I did not hear anything. You can type instead.' : text))
      }
      current.current = recognition
      try {
        recognition.start()
        setListening(true)
        setStatus('Listening…')
      } catch {
        current.current = null
        setStatus(voiceErrorMessage('unknown'))
      }
    },
    [cancel],
  )

  useEffect(() => cancel, [cancel])

  return {
    listening,
    status,
    start,
    cancel,
    clear: useCallback(() => setStatus(''), []),
  }
}
