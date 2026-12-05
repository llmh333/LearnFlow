import { useEffect } from 'react'
import { Flex } from 'antd'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { speak } from '@/lib/speech'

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
