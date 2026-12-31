/**
 * Text-to-speech with the browser's own voices: free, no API key, no backend involved. The browser
 * would use the system's default voice, often an old robotic one, so the voice is picked here.
 */

/** BCP-47 tag per supported language, for SpeechSynthesisUtterance.lang. */
const LANGUAGE_TO_BCP47: Record<string, string> = {
  en: 'en-US',
  zh: 'zh-CN',
  ja: 'ja-JP',
}

/** Beginners need more time than the browser's 1×, and slower still when they ask again. */
export type SpeechPace = 'normal' | 'slow'
const RATE: Record<SpeechPace, number> = { normal: 0.85, slow: 0.6 }

/**
 * - `ended`: spoken to the end.
 * - `stopped`: something else was played, or the browser wants a tap before any sound.
 * - `no-voice`: the browser has no voice for the language; another language's would teach it wrong.
 * - `failed`: there is a voice, but no sound came.
 */
export type SpeechResult = 'ended' | 'stopped' | 'no-voice' | 'failed'

const VOICES_TIMEOUT_MS = 1500
const START_TIMEOUT_MS = 4000
/** Chrome can drop an utterance queued in the same moment another one is cancelled. */
const AFTER_CANCEL_MS = 80
/** Between the lines of a dialogue, so they do not run into each other. */
const LINE_PAUSE_MS = 500

/** The Web Speech API isn't universally guaranteed (older browsers, some embedded webviews). */
export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

/** Apple's joke and retro voices: listed next to the real ones, first in the alphabet. */
const NOVELTY =
  /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Eddy|Flo|Fred|Good News|Grandma|Grandpa|Jester|Junior|Kathy|Organ|Ralph|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/

function quality(voice: SpeechSynthesisVoice): number {
  if (NOVELTY.test(voice.name) || /espeak|compact/i.test(voice.name)) return 0
  if (/natural|neural|premium|enhanced|siri/i.test(voice.name)) return 4
  if (voice.name.startsWith('Google')) return 3
  return voice.localService ? 1 : 2
}

/** The voices that speak `tag`, best first. Offline, voices that need the network are left out. */
export function rankVoices(
  voices: SpeechSynthesisVoice[],
  tag: string,
  online = true,
): SpeechSynthesisVoice[] {
  const wanted = tag.toLowerCase()
  // Android writes ja_JP.
  const langOf = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase()
  const score = (v: SpeechSynthesisVoice) =>
    (langOf(v) === wanted ? 100 : 0) + quality(v) * 10 + (v.default ? 1 : 0)
  return (
    voices
      .filter((v) => langOf(v).split('-')[0] === wanted.split('-')[0])
      // Hong Kong voices read Chinese characters in Cantonese.
      .filter((v) => langOf(v) !== 'zh-hk')
      .filter((v) => online || v.localService)
      .sort((a, b) => score(b) - score(a))
  )
}

/** Chrome answers with an empty list until it has loaded the voices. */
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer)
      synth.removeEventListener?.('voiceschanged', done)
      resolve(synth.getVoices())
    }
    const timer = setTimeout(done, VOICES_TIMEOUT_MS)
    synth.addEventListener?.('voiceschanged', done)
  })
}
// Ask early, so the list is there by the first tap (Safari only allows sound right at the tap).
if (isSpeechSupported()) window.speechSynthesis.getVoices?.()

/** What to say for a word: its kana, or its spelling where the reading is IPA or Pinyin (D71). */
export function spokenText(
  word: { written: string | null; reading: string },
  languageCode: string,
): string {
  return languageCode === 'ja' ? word.reading : (word.written ?? word.reading)
}

/** は and へ on their own are read "wa" and "e" (the particles); in katakana they are not. */
function utteranceText(text: string, languageCode: string): string {
  if (languageCode !== 'ja') return text
  return text === 'は' ? 'ハ' : text === 'へ' ? 'ヘ' : text
}

/**
 * The utterance being spoken. Holding on to it matters: Chrome may garbage-collect one that only
 * the browser refers to, which cuts it off or loses its `end` event.
 */
let active: { utterance: SpeechSynthesisUtterance; settle: (result: SpeechResult) => void } | null =
  null
let latestTurn = 0

/** Stops what is being spoken; whoever started it gets `stopped`. */
export function stopSpeaking(): void {
  latestTurn++
  active?.settle('stopped')
  if (isSpeechSupported()) window.speechSynthesis.cancel()
}

function utter(
  text: string,
  tag: string,
  voice: SpeechSynthesisVoice | undefined,
  pace: SpeechPace,
  pitch: number,
  onStart?: () => void,
): Promise<SpeechResult> {
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text)
    const settle = (result: SpeechResult) => {
      clearTimeout(timer)
      if (active?.utterance === utterance) active = null
      resolve(result)
    }
    // A voice from the network can hang without any event.
    const timer = setTimeout(() => {
      settle('failed')
      window.speechSynthesis.cancel()
    }, START_TIMEOUT_MS)
    if (voice) utterance.voice = voice
    utterance.lang = voice?.lang ?? tag
    utterance.rate = RATE[pace]
    utterance.pitch = pitch
    utterance.onstart = () => {
      clearTimeout(timer)
      onStart?.()
    }
    utterance.onend = () => settle('ended')
    utterance.onerror = (event) =>
      settle(
        ['interrupted', 'canceled', 'not-allowed'].includes(event.error) ? 'stopped' : 'failed',
      )
    active = { utterance, settle }
    window.speechSynthesis.speak(utterance)
  })
}

/**
 * Speaks `text` with the best voice for the language, in place of anything still being spoken. If
 * that voice fails (it may need the network), the best one on the device takes over.
 */
export async function speak(
  text: string,
  languageCode: string,
  options: { pace?: SpeechPace; pitch?: number; onStart?: () => void } = {},
): Promise<SpeechResult> {
  if (!isSpeechSupported()) return 'no-voice'
  const synth = window.speechSynthesis
  const interrupting = active !== null || synth.speaking || synth.pending
  stopSpeaking()
  const turn = latestTurn
  if (interrupting) await new Promise((resolve) => setTimeout(resolve, AFTER_CANCEL_MS))

  let voices = synth.getVoices()
  if (voices.length === 0) voices = await loadVoices()
  if (turn !== latestTurn) return 'stopped'

  const tag = LANGUAGE_TO_BCP47[languageCode] ?? languageCode
  const [best, ...others] = rankVoices(voices, tag, navigator.onLine)
  // Some webviews list no voices at all and can still speak: let the browser choose there.
  if (!best && voices.length > 0) return 'no-voice'
  const spoken = utteranceText(text, languageCode)
  const pace = options.pace ?? 'normal'
  const pitch = options.pitch ?? 1
  const result = await utter(spoken, tag, best, pace, pitch, options.onStart)
  const backup = others.find((v) => v.localService)
  if (result !== 'failed' || best?.localService !== false || !backup) return result
  return turn === latestTurn ? utter(spoken, tag, backup, pace, pitch, options.onStart) : 'stopped'
}

/**
 * Speaks several texts one after another (a whole dialogue, D57); `onEnd` runs after the last, or
 * as soon as one cannot be spoken, with how it went. `pitch` tells two speakers apart when the
 * device has a single voice. Returns a function that stops it.
 */
export function speakAll(
  texts: string[],
  languageCode: string,
  handlers?: {
    pitch?: (index: number) => number
    onLine?: (index: number) => void
    onEnd?: (result: SpeechResult) => void
  },
): () => void {
  let stopped = false
  const run = async () => {
    let result: SpeechResult = 'ended'
    for (let i = 0; i < texts.length && !stopped; i++) {
      if (i > 0) await new Promise((resolve) => setTimeout(resolve, LINE_PAUSE_MS))
      if (stopped) return
      handlers?.onLine?.(i)
      result = await speak(texts[i], languageCode, { pitch: handlers?.pitch?.(i) })
      if (result !== 'ended') break
    }
    if (!stopped) handlers?.onEnd?.(result)
  }
  void run()
  return () => {
    stopped = true
    stopSpeaking()
  }
}
