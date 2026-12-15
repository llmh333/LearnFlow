/** BCP-47 tag per supported language, for SpeechSynthesisUtterance.lang. */
const LANGUAGE_TO_BCP47: Record<string, string> = {
  en: 'en-US',
  zh: 'zh-CN',
  ja: 'ja-JP',
}

/** The Web Speech API isn't universally guaranteed (older browsers, some embedded webviews). */
export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

/**
 * Speaks `text` aloud using the browser's built-in text-to-speech voices — free, no API key, no
 * backend involved. Cancels any utterance already in progress first, so rapid clicks don't queue
 * up and play back-to-back.
 */
export function speak(
  text: string,
  languageCode: string,
  handlers?: { onStart?: () => void; onEnd?: () => void; rate?: number },
): void {
  if (!isSpeechSupported()) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = LANGUAGE_TO_BCP47[languageCode] ?? languageCode
  // 0.7× for listening practice (D48); the browser default otherwise.
  if (handlers?.rate) utterance.rate = handlers.rate
  if (handlers?.onStart) utterance.onstart = handlers.onStart
  if (handlers?.onEnd) utterance.onend = handlers.onEnd
  window.speechSynthesis.speak(utterance)
}

/**
 * Speaks several texts one after another (a whole dialogue, D57); `onEnd` runs after the last.
 * Returns a function that stops it.
 */
export function speakAll(
  texts: string[],
  languageCode: string,
  handlers?: { onLine?: (index: number) => void; onEnd?: () => void },
): () => void {
  let stopped = false
  if (!isSpeechSupported()) {
    handlers?.onEnd?.()
    return () => {}
  }
  const next = (i: number) => {
    if (stopped) return
    if (i >= texts.length) {
      handlers?.onEnd?.()
      return
    }
    handlers?.onLine?.(i)
    speak(texts[i], languageCode, { onEnd: () => next(i + 1) })
  }
  next(0)
  return () => {
    stopped = true
    if (isSpeechSupported()) window.speechSynthesis.cancel()
  }
}
