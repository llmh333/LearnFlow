import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isSpeechSupported, rankVoices, speak, speakAll, spokenText, stopSpeaking } from './speech'

interface FakeUtterance {
  text: string
  lang: string
  rate: number
  voice?: SpeechSynthesisVoice
  onstart?: () => void
  onend?: () => void
  onerror?: (event: { error: string }) => void
}

function voice(name: string, lang: string, extra: Partial<SpeechSynthesisVoice> = {}) {
  return { name, lang, localService: true, default: false, ...extra } as SpeechSynthesisVoice
}

const DAVID = voice('Microsoft David - English (United States)', 'en-US', { default: true })
const HARUKA = voice('Microsoft Haruka - Japanese (Japan)', 'ja-JP')
const GOOGLE_JA = voice('Google 日本語', 'ja-JP', { localService: false })
const GOOGLE_US = voice('Google US English', 'en-US', { localService: false })

describe('speech', () => {
  let voices: SpeechSynthesisVoice[]
  let spoken: FakeUtterance[]
  const cancel = vi.fn()
  let onVoicesChanged: (() => void) | undefined

  beforeEach(() => {
    vi.useFakeTimers()
    voices = [DAVID, HARUKA, GOOGLE_JA, GOOGLE_US]
    spoken = []
    cancel.mockReset()
    vi.stubGlobal('speechSynthesis', {
      speaking: false,
      pending: false,
      speak: (u: FakeUtterance) => spoken.push(u),
      cancel,
      getVoices: () => voices,
      addEventListener: (_: string, listener: () => void) => (onVoicesChanged = listener),
      removeEventListener: () => (onVoicesChanged = undefined),
    })
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      vi.fn().mockImplementation(function (this: FakeUtterance, text: string) {
        this.text = text
      }),
    )
  })

  afterEach(() => {
    stopSpeaking()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('knows whether the browser can speak', async () => {
    expect(isSpeechSupported()).toBe(true)
    vi.unstubAllGlobals()
    expect(isSpeechSupported()).toBe(false)
    expect(await speak('achieve', 'en')).toBe('no-voice')
  })

  describe('rankVoices', () => {
    const names = (list: SpeechSynthesisVoice[]) => list.map((v) => v.name)

    it('puts natural voices first, then Google, then the old system ones', () => {
      const nanami = voice('Microsoft Nanami Online (Natural) - Japanese (Japan)', 'ja-JP', {
        localService: false,
      })
      expect(names(rankVoices([HARUKA, DAVID, GOOGLE_JA, nanami], 'ja-JP'))).toEqual(
        names([nanami, GOOGLE_JA, HARUKA]),
      )
    })

    it('leaves out voices that need the network when offline', () => {
      expect(names(rankVoices([GOOGLE_JA, HARUKA], 'ja-JP', false))).toEqual([HARUKA.name])
    })

    it('prefers the accent taught, and reads Android language tags', () => {
      const uk = voice('Google UK English Female', 'en-GB', { localService: false })
      const android = voice('English United States', 'en_US')
      expect(names(rankVoices([uk, android], 'en-US'))).toEqual([android.name, uk.name])
    })

    it('never reads Mandarin with a Cantonese voice, nor picks a joke voice over a real one', () => {
      expect(rankVoices([voice('Google 粤語（香港）', 'zh-HK')], 'zh-CN')).toEqual([])
      const real = voice('Samantha', 'en-US')
      expect(rankVoices([voice('Bad News', 'en-US'), real], 'en-US')[0]).toBe(real)
    })
  })

  describe('speak', () => {
    it('uses the best voice, slower than the browser default', async () => {
      const result = speak('ほん', 'ja')
      expect(spoken[0]).toMatchObject({ text: 'ほん', lang: 'ja-JP', voice: GOOGLE_JA, rate: 0.85 })
      spoken[0].onstart?.()
      spoken[0].onend?.()
      expect(await result).toBe('ended')

      void speak('ほん', 'ja', { pace: 'slow' })
      expect(spoken[1].rate).toBe(0.6)
    })

    it('waits for the voices when the browser has not loaded them yet', async () => {
      voices = []
      void speak('water', 'en')
      expect(spoken).toHaveLength(0)
      voices = [DAVID, GOOGLE_US]
      onVoicesChanged?.()
      await vi.advanceTimersByTimeAsync(0)
      expect(spoken[0].voice).toBe(GOOGLE_US)
    })

    it('says so instead of reading with a voice of another language', async () => {
      voices = [DAVID, HARUKA]
      expect(await speak('你好', 'zh')).toBe('no-voice')
      expect(spoken).toHaveLength(0)
    })

    it('leaves a pause after cancelling, and tells the first caller it was stopped', async () => {
      const first = speak('いち', 'ja')
      const second = speak('に', 'ja')
      expect(await first).toBe('stopped')
      expect(cancel).toHaveBeenCalled()
      expect(spoken).toHaveLength(1)
      await vi.advanceTimersByTimeAsync(100)
      expect(spoken.map((u) => u.text)).toEqual(['いち', 'に'])
      spoken[1].onend?.()
      expect(await second).toBe('ended')
    })

    it('only speaks the last of several quick taps', async () => {
      void speak('いち', 'ja')
      void speak('に', 'ja')
      void speak('さん', 'ja')
      await vi.advanceTimersByTimeAsync(100)
      expect(spoken.map((u) => u.text)).toEqual(['いち', 'さん'])
    })

    it('falls back to a voice on the device when the network one fails or hangs', async () => {
      const failing = speak('ほん', 'ja')
      spoken[0].onerror?.({ error: 'network' })
      await vi.advanceTimersByTimeAsync(0)
      expect(spoken[1].voice).toBe(HARUKA)
      spoken[1].onend?.()
      expect(await failing).toBe('ended')

      void speak('ほん', 'ja')
      await vi.advanceTimersByTimeAsync(4000)
      expect(spoken[3].voice).toBe(HARUKA)
    })

    it('reads は and へ alone as the letters, not the particles', () => {
      void speak('は', 'ja')
      expect(spoken[0].text).toBe('ハ')
    })
  })

  it('speaks the spelling, never an IPA or Pinyin transcription', () => {
    expect(spokenText({ written: 'water', reading: 'ˈwɔtɚ' }, 'en')).toBe('water')
    expect(spokenText({ written: '你好', reading: 'nǐ hǎo' }, 'zh')).toBe('你好')
    expect(spokenText({ written: '本', reading: 'ほん' }, 'ja')).toBe('ほん')
  })

  it('speaks a dialogue line by line and can be stopped', async () => {
    const onEnd = vi.fn()
    const stop = speakAll(['いち', 'に', 'さん'], 'ja', { onEnd })
    spoken[0].onend?.()
    await vi.advanceTimersByTimeAsync(600)
    expect(spoken.map((u) => u.text)).toEqual(['いち', 'に'])
    stop()
    await vi.advanceTimersByTimeAsync(1000)
    expect(spoken).toHaveLength(2)
    expect(onEnd).not.toHaveBeenCalled()
  })

  it('tells why a dialogue ended before its last line', async () => {
    const onEnd = vi.fn()
    speakAll(['いち', 'に'], 'xx', { onEnd })
    await vi.advanceTimersByTimeAsync(2000)
    expect(onEnd).toHaveBeenCalledExactlyOnceWith('no-voice')
  })
})
