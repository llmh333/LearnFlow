import { useState } from 'react'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { Flex, Switch } from 'antd'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { cn } from '@/lib/cn'
import { WordLookupPopover } from './WordLookupPopover'
import type { Passage } from '@/types/domain'

/**
 * Reads a lesson's dialogue or text (D44): furigana and the translation can be switched off, and
 * tapping a character looks up its word (D46). `startPlain`: furigana and translation
 * off until asked for, for a lesson that only reviews (D115) or assesses (D123).
 */
export function PassageReader({
  passage,
  startPlain = false,
}: {
  passage: Passage
  startPlain?: boolean
}) {
  const study = useStudyLanguage()
  const [furigana, setFurigana] = useState(!startPlain)
  const isZh = study.code === 'zh'
  const readingLabel = isZh ? 'Pinyin' : 'Furigana'
  // A text only read to check understanding hides its answer too; one already heard is explained.
  const [translation, setTranslation] = useState(!startPlain || passage.kind === 'LISTENING')
  const speakers = [...new Set(passage.lines.map((l) => l.speaker).filter(Boolean))]

  return (
    <Flex vertical gap={12} className="w-full">
      <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{passage.title}</h2>
      <Flex wrap gap={16} className="text-sm text-slate-600 dark:text-slate-300">
        {!study.separatesWords && (
          <label className="flex items-center gap-2">
            <Switch
              size="small"
              checked={furigana}
              onChange={setFurigana}
              aria-label={readingLabel}
            />
            {readingLabel}
          </label>
        )}
        <label className="flex items-center gap-2">
          <Switch
            size="small"
            checked={translation}
            onChange={setTranslation}
            aria-label="Bản dịch"
          />
          Bản dịch
        </label>
      </Flex>
      <p className="text-xs text-slate-500">Chạm vào từ để tra nghĩa.</p>
      <Flex vertical gap={10}>
        {passage.lines.map((line, i) => {
          const right = line.speaker !== null && speakers.indexOf(line.speaker) % 2 === 1
          return (
            <Flex
              key={i}
              vertical
              gap={2}
              className={cn(
                'max-w-[90%] rounded-2xl px-3 py-2',
                line.speaker === null
                  ? 'max-w-full'
                  : right
                    ? 'self-end bg-sky-50 dark:bg-sky-950/40'
                    : 'self-start bg-slate-100 dark:bg-slate-800',
              )}
            >
              {line.speaker && (
                <span className="text-xs font-bold text-slate-500">{line.speaker}</span>
              )}
              <Flex align="center" gap={4}>
                <WordLookupPopover
                  sentence={line.sentence}
                  showFurigana={furigana}
                  className="text-lg leading-loose text-slate-800 dark:text-slate-100"
                />
                <PronounceButton word={line.sentence.text} languageCode={study.code} />
              </Flex>
              {translation && (
                <span lang="vi" className="text-sm text-slate-600 dark:text-slate-300">
                  {line.sentence.translationVi}
                </span>
              )}
            </Flex>
          )
        })}
      </Flex>
    </Flex>
  )
}
