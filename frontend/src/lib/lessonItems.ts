import type {
  GrammarItem,
  HanCharacterItem,
  Kana,
  LessonDetail,
  SentenceItem,
  WordItem,
} from '@/types/domain'

/** One item a lesson introduces, tagged with its type. */
export type IntroItem =
  | { kind: 'kana'; item: Kana }
  | { kind: 'word'; item: WordItem }
  | { kind: 'kanji'; item: HanCharacterItem }
  | { kind: 'grammar'; item: GrammarItem }
  | { kind: 'sentence'; item: SentenceItem }

/** Every item of the lesson in teaching order: kana, words, kanji, grammar, then sentences. */
export function introItems(lesson: LessonDetail): IntroItem[] {
  return [
    ...lesson.kana.map((item) => ({ kind: 'kana' as const, item })),
    ...lesson.words.map((item) => ({ kind: 'word' as const, item })),
    ...lesson.characters.map((item) => ({ kind: 'kanji' as const, item })),
    ...lesson.grammar.map((item) => ({ kind: 'grammar' as const, item })),
    ...lesson.sentences.map((item) => ({ kind: 'sentence' as const, item })),
  ]
}
