import { Flex } from 'antd'
import { RubyText } from './RubyText'
import type { Passage } from '@/types/domain'

/** A passage to answer a question about: no lookup, no translation. `hiddenLine` shows only its meaning. */
export function PassageLines({ passage, hiddenLine }: { passage: Passage; hiddenLine?: number }) {
  return (
    <Flex vertical gap={6} className="w-full rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
      {passage.lines.map(({ speaker, sentence }, i) => (
        <p key={i} className="text-lg leading-loose text-slate-800 dark:text-slate-100">
          {speaker && <b className="mr-2 text-sm text-slate-500">{speaker}</b>}
          {i === hiddenLine ? (
            <span className="border-b-4 border-sky-400 text-base italic">
              ({sentence.translationVi})
            </span>
          ) : (
            <RubyText text={sentence.text} furigana={sentence.furigana} />
          )}
        </p>
      ))}
    </Flex>
  )
}
