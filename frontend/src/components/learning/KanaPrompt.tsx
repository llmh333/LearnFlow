import { useEffect, useState } from 'react'
import { Flex } from 'antd'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { cn } from '@/lib/cn'
import { speechProblem } from '@/hooks/usePronunciation'
import { speak } from '@/lib/speech'
import { RubyText } from './RubyText'

/** The big character of a "see the kana" question; the box widens for two (りょ). */
export function KanaPrompt({ character }: { character: string }) {
  return (
    <Flex
      align="center"
      justify="center"
      className="h-36 min-w-36 rounded-3xl border-2 border-b-4 border-slate-200 bg-white px-4 text-7xl font-bold whitespace-nowrap text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      lang="ja"
    >
      {character}
    </Flex>
  )
}

/**
 * A "listen" prompt: speaks the text once on show, with a button to replay. In the study language
 * unless `languageCode` says otherwise (kana are always Japanese).
 */
export function ListenPrompt({ text, languageCode }: { text: string; languageCode?: string }) {
  const study = useStudyLanguage()
  const lang = languageCode ?? study.code
  const [problem, setProblem] = useState<string | null>(null)
  useEffect(() => {
    let shown = true
    void speak(text, lang).then((result) => {
      if (shown) setProblem(speechProblem(result, lang))
    })
    return () => {
      shown = false
    }
  }, [text, lang])

  return (
    <Flex vertical align="center" gap={8}>
      <Flex
        vertical
        align="center"
        justify="center"
        gap={8}
        className="h-36 w-36 rounded-3xl border-2 border-b-4 border-sky-200 bg-sky-50 dark:border-sky-900 dark:bg-sky-950"
      >
        <PronounceButton word={text} languageCode={lang} size={36} className="h-16 w-16" />
        <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">
          Chạm để nghe lại
        </span>
      </Flex>
      {problem && (
        <p
          role="status"
          className="max-w-xs text-center text-sm text-amber-700 dark:text-amber-300"
        >
          {problem}
        </p>
      )}
    </Flex>
  )
}

/**
 * A word or kanji shown big: with furigana when a reading is given in Japanese, with its IPA
 * underneath in languages written in latin letters (D71).
 */
export function WordPrompt({ text, reading }: { text: string; reading?: string | null }) {
  const study = useStudyLanguage()
  return (
    <Flex
      vertical
      align="center"
      justify="center"
      gap={6}
      className="min-h-36 min-w-36 rounded-3xl border-2 border-b-4 border-slate-200 bg-white px-6 py-4 text-5xl font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      {study.usesKana ? (
        <RubyText text={text} reading={reading} />
      ) : (
        <>
          <span lang={study.code}>{text}</span>
          {reading && <IpaText ipa={reading} className="text-lg font-medium" />}
        </>
      )}
    </Flex>
  )
}

/** A US IPA transcription (D71) between slashes, in a font with the IPA symbols. */
export function IpaText({ ipa, className }: { ipa: string; className?: string }) {
  const study = useStudyLanguage()
  // Chinese readings are Pinyin (D83): shown as they are, not between the slashes of an IPA.
  const pinyin = study.code === 'zh'
  return (
    <span
      lang={pinyin ? 'zh-Latn' : undefined}
      className={cn(!pinyin && 'font-sans', 'text-slate-500 dark:text-slate-400', className)}
      aria-label={`${pinyin ? 'Pinyin' : 'Phát âm'} ${ipa}`}
    >
      {pinyin ? ipa : `/${ipa}/`}
    </span>
  )
}

/** A sentence to read, with its kana reading in small type underneath. */
export function SentencePrompt({ text, reading }: { text: string; reading?: string | null }) {
  const study = useStudyLanguage()
  return (
    <Flex
      vertical
      align="center"
      gap={6}
      className="w-full max-w-md rounded-3xl border-2 border-b-4 border-slate-200 bg-white px-5 py-4 dark:border-slate-700 dark:bg-slate-900"
    >
      <span
        lang={study.code || undefined}
        className="text-center text-2xl font-bold text-slate-800 dark:text-slate-100"
      >
        {text}
      </span>
      {reading && (study.usesKana || study.code === 'zh') && (
        <span
          lang={study.usesKana ? 'ja' : 'zh-Latn'}
          className="text-center text-sm text-slate-500 dark:text-slate-400"
        >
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

/** An example sentence with its grammar part hidden (D63); in a test the pattern is not given. */
export function ClozePrompt({
  pattern,
  cloze,
  translation,
}: {
  pattern?: string
  cloze: { before: string; after: string }
  translation: string
}) {
  const study = useStudyLanguage()
  const lang = study.code || undefined
  return (
    <Flex vertical gap={8} align="center">
      {pattern && (
        <span lang={lang} className="text-sm font-bold text-sky-700 dark:text-sky-300">
          {pattern}
        </span>
      )}
      <span
        lang={lang}
        className="text-center text-2xl font-bold text-slate-800 dark:text-slate-100"
      >
        {cloze.before}
        <span
          className="mx-1 inline-block min-w-12 border-b-4 border-sky-400"
          aria-label="chỗ trống"
        >
          {'\u00a0'}
        </span>
        {cloze.after}
      </span>
      <span lang="vi" className="text-center text-sm text-slate-500 dark:text-slate-400">
        {translation}
      </span>
    </Flex>
  )
}
