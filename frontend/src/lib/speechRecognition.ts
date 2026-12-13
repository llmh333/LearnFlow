/**
 * Speech recognition for shadowing (D50) over the Web Speech API. The types are declared here by
 * hand: TypeScript's DOM library has none and no dependency is added for them. Chrome sends the
 * audio to Google to recognise it; LearnFlow keeps no audio (D51).
 */

interface RecognitionAlternative {
  transcript: string
}
interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<RecognitionAlternative>>
}
interface RecognitionErrorEvent {
  error: string
}
interface Recognition {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  onresult: ((event: RecognitionResultEvent) => void) | null
  onerror: ((event: RecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start: () => void
  abort: () => void
}
type RecognitionConstructor = new () => Recognition

function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: RecognitionConstructor
    webkitSpeechRecognition?: RecognitionConstructor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/** Firefox has no recognition: shadowing falls back to rating yourself (D50). */
export function isRecognitionSupported(): boolean {
  return recognitionConstructor() !== null
}

/** Why listening stopped without a transcript: no speech, the mic was refused, or another error. */
export type RecognitionFailure = 'no-speech' | 'not-allowed' | 'error'

export interface RecognitionSession {
  /** Every alternative the recogniser heard, best first. */
  result: Promise<string[]>
  cancel: () => void
}

/** Listens for one utterance in Japanese; rejects with a {@link RecognitionFailure}. */
export function listenOnce(lang = 'ja-JP'): RecognitionSession {
  const Ctor = recognitionConstructor()
  if (!Ctor) {
    return { result: Promise.reject<string[]>('error'), cancel: () => {} }
  }
  const recognition = new Ctor()
  recognition.lang = lang
  recognition.interimResults = false
  recognition.continuous = false
  recognition.maxAlternatives = 5
  const result = new Promise<string[]>((resolve, reject) => {
    let heard: string[] | null = null
    recognition.onresult = (event) => {
      const first = event.results[0]
      heard = first ? Array.from(first, (alt) => alt.transcript) : []
    }
    recognition.onerror = (event) =>
      reject(
        event.error === 'not-allowed' || event.error === 'service-not-allowed'
          ? 'not-allowed'
          : event.error === 'no-speech'
            ? 'no-speech'
            : 'error',
      )
    recognition.onend = () => (heard && heard.length > 0 ? resolve(heard) : reject('no-speech'))
  })
  recognition.start()
  return { result, cancel: () => recognition.abort() }
}

const CONSENT_KEY = 'learnflow.micConsent'

/** Whether the learner agreed to the mic notice (D51); kept in this browser only. */
export function hasMicConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === 'yes'
  } catch {
    return false
  }
}

export function giveMicConsent(): void {
  try {
    localStorage.setItem(CONSENT_KEY, 'yes')
  } catch {
    // Private mode without storage: ask again next time.
  }
}
