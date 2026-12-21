import { useState } from 'react'
import { Flex, Popover, Spin, Tag } from 'antd'
import { Button } from '@/components/ui/Button'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { useLookup } from '@/hooks/useDictionary'
import { useAddWordToReview } from '@/hooks/useReviews'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { IpaText } from './KanaPrompt'
import { RubyText } from './RubyText'
import type { SentenceItem, WordSummary } from '@/types/domain'

function WordCard({ word }: { word: WordSummary }) {
  const study = useStudyLanguage()
  const add = useAddWordToReview()
  return (
    <Flex vertical gap={8} className="max-w-64">
      <Flex align="center" gap={8}>
        {study.usesKana ? (
          <RubyText
            text={word.written ?? word.reading}
            reading={word.written ? word.reading : null}
            className="text-2xl font-bold"
          />
        ) : (
          <Flex vertical>
            <span lang={study.code} className="text-2xl font-bold">
              {word.written ?? word.reading}
            </span>
            <IpaText ipa={word.reading} className="text-sm" />
          </Flex>
        )}
        <PronounceButton
          word={study.usesKana ? word.reading : (word.written ?? word.reading)}
          languageCode={study.code}
          size={16}
        />
        {word.level && <Tag className="m-0">{word.level}</Tag>}
      </Flex>
      <span lang="vi" className="text-sm text-slate-700 dark:text-slate-200">
        {word.meaningsVi.join('; ')}
      </span>
      {add.data ? (
        <span role="status" className="text-sm font-semibold text-lime-700 dark:text-lime-300">
          {add.data.created ? 'Added to your reviews' : 'Already in your reviews'}
        </span>
      ) : (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={add.isPending}
          onClick={() => add.mutate(word.id)}
        >
          Add to reviews
        </Button>
      )}
      {add.isError && <span className="text-xs text-red-600">Could not add the word.</span>}
    </Flex>
  )
}

function LookupContent({ text, offset }: { text: string; offset: number }) {
  const study = useStudyLanguage()
  const lookup = useLookup(study.code, text, offset)
  if (lookup.isLoading) return <Spin size="small" />
  if (lookup.isError || !lookup.data) {
    return <span className="text-sm text-red-600">Could not look this up.</span>
  }
  if (!lookup.data.word) {
    return (
      <span className="text-sm text-slate-500">
        <span lang={study.code || undefined}>{text.slice(lookup.data.start, lookup.data.end)}</span>{' '}
        is not in the dictionary yet.
      </span>
    )
  }
  return <WordCard key={lookup.data.word.id} word={lookup.data.word} />
}

/**
 * A sentence whose characters can be tapped to look up the word under them (D46): a popover shows
 * its reading, meaning, sound and an "Add to reviews" button.
 */
export function WordLookupPopover({
  sentence,
  showFurigana = true,
  className,
}: {
  sentence: SentenceItem
  showFurigana?: boolean
  className?: string
}) {
  const study = useStudyLanguage()
  const [offset, setOffset] = useState<number | null>(null)
  const lookup = useLookup(study.code, sentence.text, offset)
  return (
    <Popover
      open={offset !== null}
      onOpenChange={(open) => !open && setOffset(null)}
      trigger="click"
      content={offset !== null && <LookupContent text={sentence.text} offset={offset} />}
    >
      <span>
        <RubyText
          text={sentence.text}
          reading={sentence.reading}
          furigana={sentence.furigana}
          showFurigana={showFurigana}
          onCharClick={setOffset}
          highlight={offset !== null && lookup.data ? lookup.data : null}
          className={className}
        />
      </span>
    </Popover>
  )
}
