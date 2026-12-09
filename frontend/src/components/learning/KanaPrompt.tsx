import { useEffect } from 'react'
import { Flex } from 'antd'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { speak } from '@/lib/speech'
import { RubyText } from './RubyText'

/** The big character shown in a "see the kana" question. */
export function KanaPrompt({ character }: { character: string }) {
  return (
    <Flex
      align="center"
      justify="center"
      className="h-36 w-36 rounded-3xl border-2 border-b-4 border-slate-200 bg-white text-7xl font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      lang="ja"
    >
      {character}
    </Flex>
  )
}

/** A "listen" prompt: speaks the kana once on show, with a button to replay. */
export function ListenPrompt({ text }: { text: string }) {
  useEffect(() => {
    speak(text, 'ja')
  }, [text])

  return (
    <Flex
      vertical
      align="center"
      justify="center"
      gap={8}
      className="h-36 w-36 rounded-3xl border-2 border-b-4 border-sky-200 bg-sky-50 dark:border-sky-900 dark:bg-sky-950"
    >
      <PronounceButton word={text} languageCode="ja" size={36} className="h-16 w-16" />
      <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">Tap to replay</span>
    </Flex>
  )
}

/** A word or kanji shown big, with furigana when a reading is given. */
export function WordPrompt({ text, reading }: { text: string; reading?: string | null }) {
  return (
    <Flex
      align="center"
      justify="center"
      className="min-h-36 min-w-36 rounded-3xl border-2 border-b-4 border-slate-200 bg-white px-6 py-4 text-5xl font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      <RubyText text={text} reading={reading} />
    </Flex>
  )
}

/** A sentence to read, with its kana reading in small type underneath. */
export function SentencePrompt({ text, reading }: { text: string; reading?: string | null }) {
  return (
    <Flex
      vertical
      align="center"
      gap={6}
      className="w-full max-w-md rounded-3xl border-2 border-b-4 border-slate-200 bg-white px-5 py-4 dark:border-slate-700 dark:bg-slate-900"
    >
      <span lang="ja" className="text-center text-2xl font-bold text-slate-800 dark:text-slate-100">
        {text}
      </span>
      {reading && (
        <span lang="ja" className="text-center text-sm text-slate-500 dark:text-slate-400">
          {reading}
        </span>
      )}
    </Flex>
  )
}

/** A meaning to recall the word for. */
export function MeaningPrompt({ meaning }: { meaning: string }) {
  return (
    <Flex
      align="center"
      justify="center"
      className="min-h-28 w-full max-w-md rounded-3xl border-2 border-b-4 border-amber-200 bg-amber-50 px-6 py-4 text-center text-2xl font-extrabold text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200"
    >
      {meaning}
    </Flex>
  )
}
