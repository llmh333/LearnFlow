import { useState } from 'react'
import { IpaText } from './KanaPrompt'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { Link } from 'react-router-dom'
import { Flex, Tag } from 'antd'
import { AskAiDrawer } from '@/components/grammar/AskAiDrawer'
import { Button } from '@/components/ui/Button'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { WordStrokeOrder } from '@/components/review/WordStrokeOrder'
import { RubyText } from './RubyText'
import { readingLang } from '@/lib/languages'
import { spokenText } from '@/lib/speech'
import type { IntroItem } from '@/lib/lessonItems'
import type { GrammarItem, SentenceItem } from '@/types/domain'

export function Sentence({ sentence }: { sentence: SentenceItem }) {
  const study = useStudyLanguage()
  return (
    <Flex vertical gap={2} className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800">
      <Flex align="center" gap={6}>
        <span
          lang={study.code || undefined}
          className="text-lg font-semibold text-slate-800 dark:text-slate-100"
        >
          {sentence.text}
        </span>
        <PronounceButton word={sentence.text} languageCode={study.code} />
      </Flex>
      {sentence.reading && (
        <span lang={readingLang(study.code)} className="text-xs text-slate-500 dark:text-slate-400">
          {sentence.reading}
        </span>
      )}
      <span className="text-sm text-slate-600 dark:text-slate-300">{sentence.translationVi}</span>
    </Flex>
  )
}

/** The two kana whose romaji misleads. */
const KANA_NOTES: Record<string, string> = {
  wo: 'Đọc như お (o), nhưng gõ là wo. Chữ を (Hiragana) hầu như chỉ làm trợ từ chỉ tân ngữ: ほんをよみます. Chữ ヲ (Katakana) rất hiếm gặp.',
  n: 'Một nhịp riêng, dài bằng các chữ khác: さん có hai nhịp (さ・ん).',
}

/** Introduces one lesson item before the practice: what it is, how it sounds, how it is written. */
export function LessonIntroCard({ intro }: { intro: IntroItem }) {
  const study = useStudyLanguage()
  switch (intro.kind) {
    case 'kana': {
      const k = intro.item
      return (
        <Flex vertical gap={16} align="center">
          <Flex align="center" gap={16}>
            <span lang="ja" className="text-7xl font-bold text-slate-800 dark:text-slate-100">
              {k.character}
            </span>
            <Flex vertical align="center" gap={4}>
              <span className="text-3xl font-extrabold text-slate-600 dark:text-slate-300">
                {k.romaji}
              </span>
              <PronounceButton word={k.character} languageCode="ja" />
            </Flex>
          </Flex>
          {KANA_NOTES[k.romaji] && (
            <p className="w-full rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              {KANA_NOTES[k.romaji]}
            </p>
          )}
          <WordStrokeOrder word={k.character} languageCode="ja" />
        </Flex>
      )
    }
    case 'word': {
      const w = intro.item
      return (
        <Flex vertical gap={12} align="center" className="w-full">
          <Flex align="center" gap={12}>
            {study.usesKana ? (
              <RubyText
                text={w.written ?? w.reading}
                reading={w.written ? w.reading : null}
                className="text-5xl font-bold text-slate-800 dark:text-slate-100"
              />
            ) : (
              <Flex vertical align="center">
                <span
                  lang={study.code}
                  className="text-5xl font-bold text-slate-800 dark:text-slate-100"
                >
                  {w.written ?? w.reading}
                </span>
                <IpaText ipa={w.reading} className="text-lg" />
              </Flex>
            )}
            <PronounceButton word={spokenText(w, study.code)} languageCode={study.code} />
          </Flex>
          <p className="text-center text-xl font-bold text-slate-700 dark:text-slate-200">
            {w.meaningsVi.join(', ')}
          </p>
          {w.partOfSpeech.length > 0 && (
            <Flex gap={4} wrap justify="center">
              {w.partOfSpeech.map((p) => (
                <Tag key={p} className="m-0">
                  {p}
                </Tag>
              ))}
            </Flex>
          )}
          {w.note && (
            <p className="w-full rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              {w.note}
            </p>
          )}
        </Flex>
      )
    }
    case 'kanji': {
      const c = intro.item
      return (
        <Flex vertical gap={12} align="center" className="w-full">
          <Flex align="center" gap={16}>
            <span lang="ja" className="text-7xl font-bold text-slate-800 dark:text-slate-100">
              {c.character}
            </span>
            <Flex vertical gap={2}>
              {c.hanViet.length > 0 && (
                <span className="text-lg font-extrabold text-rose-600 dark:text-rose-300">
                  {c.hanViet.join(', ')}
                </span>
              )}
              <span className="text-base font-semibold text-slate-700 dark:text-slate-200">
                {c.meaningsVi.join(', ')}
              </span>
            </Flex>
          </Flex>
          <Flex vertical gap={2} className="text-sm text-slate-600 dark:text-slate-300">
            {c.onReadings.length > 0 && <span lang="ja">Âm On: {c.onReadings.join('、')}</span>}
            {c.kunReadings.length > 0 && <span lang="ja">Âm Kun: {c.kunReadings.join('、')}</span>}
          </Flex>
          <WordStrokeOrder word={c.character} languageCode="ja" />
        </Flex>
      )
    }
    case 'grammar':
      return <GrammarIntro grammar={intro.item} />
    case 'sentence':
      return <SentenceIntro sentence={intro.item} />
  }
}

/** A sentence on its own step: centred like the word and character steps, as wide as the button. */
function SentenceIntro({ sentence: s }: { sentence: SentenceItem }) {
  const study = useStudyLanguage()
  return (
    <Flex
      vertical
      gap={8}
      align="center"
      className="w-full rounded-3xl border-2 border-b-4 border-slate-200 bg-white px-5 py-6 text-center dark:border-slate-700 dark:bg-slate-900"
    >
      <span
        lang={study.code || undefined}
        className="text-3xl font-bold text-slate-800 dark:text-slate-100"
      >
        {s.text}
      </span>
      {s.reading && (
        <span
          lang={readingLang(study.code)}
          className="text-base text-slate-500 dark:text-slate-400"
        >
          {s.reading}
        </span>
      )}
      <span className="text-lg font-semibold text-slate-700 dark:text-slate-200">
        {s.translationVi}
      </span>
      <PronounceButton word={s.text} languageCode={study.code} className="mt-2" />
    </Flex>
  )
}

/** A grammar point in a lesson, with a way to the grammar book (D64) and to ask AI (D66). */
function GrammarIntro({ grammar: g }: { grammar: GrammarItem }) {
  const study = useStudyLanguage()
  const [askOpen, setAskOpen] = useState(false)
  return (
    <Flex vertical gap={12} className="w-full">
      <span
        lang={study.code || undefined}
        className="text-center text-3xl font-extrabold text-sky-700 dark:text-sky-300"
      >
        {g.pattern}
      </span>
      {g.meaningVi && (
        <p className="text-center text-lg font-bold text-slate-700 dark:text-slate-200">
          {g.meaningVi}
        </p>
      )}
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {g.explanationVi}
      </p>
      {g.examples.map((s) => (
        <Sentence key={s.key} sentence={s} />
      ))}
      <Flex align="center" justify="space-between" gap={8} wrap>
        <Link
          to={`/grammar/${encodeURIComponent(g.key)}`}
          className="text-sm font-semibold text-sky-600 dark:text-sky-400"
        >
          Mở trong sổ ngữ pháp
        </Link>
        <Button type="button" variant="sky" size="sm" onClick={() => setAskOpen(true)}>
          ✨ Hỏi AI
        </Button>
      </Flex>
      <AskAiDrawer
        open={askOpen}
        onClose={() => setAskOpen(false)}
        languageCode={g.key.split('.')[0]}
        title={g.pattern}
        grammarKey={g.key}
      />
    </Flex>
  )
}
