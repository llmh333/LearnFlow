import { useState } from 'react'
import { speak, type SpeechPace, type SpeechResult } from '@/lib/speech'

const LANGUAGE_NAME: Record<string, string> = {
  ja: 'tiếng Nhật',
  en: 'tiếng Anh',
  zh: 'tiếng Trung',
}

/** What to tell the learner when no sound came; null when there is nothing to say. */
export function speechProblem(result: SpeechResult, languageCode: string): string | null {
  if (result === 'no-voice') {
    const name = LANGUAGE_NAME[languageCode] ?? 'cho ngôn ngữ này'
    return `Trình duyệt này chưa có giọng đọc ${name}. Bạn thử Chrome hoặc Edge nhé.`
  }
  if (result === 'failed') return 'Chưa phát được tiếng. Bạn kiểm tra mạng rồi thử lại nhé.'
  return null
}

/**
 * Plays one text. The first tap is at the normal pace, the next one slower, then normal again.
 * `play` resolves to what to tell the learner when no sound came, or null.
 */
export function usePronunciation(text: string, languageCode: string) {
  const [speaking, setSpeaking] = useState(false)
  const [last, setLast] = useState<{ text: string; pace: SpeechPace } | null>(null)
  const nextPace: SpeechPace = last?.text === text && last.pace === 'normal' ? 'slow' : 'normal'

  async function play(pace: SpeechPace = nextPace): Promise<string | null> {
    setLast({ text, pace })
    const result = await speak(text, languageCode, { pace, onStart: () => setSpeaking(true) })
    setSpeaking(false)
    return speechProblem(result, languageCode)
  }

  return { play, speaking, nextPace }
}
