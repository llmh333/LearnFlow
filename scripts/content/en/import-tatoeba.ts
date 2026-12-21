// Finds short English Tatoeba sentences with a Vietnamese translation for a word list (D72), with
// both sentences' ids and authors (CC BY 2.0 FR requires crediting every sentence's author).
// Downloads: https://downloads.tatoeba.org/exports/per_language/ — eng/eng_sentences_detailed.tsv,
// vie/vie_sentences_detailed.tsv, vie/vie-eng_links.tsv. Do not use Tatoeba audio.
//
//   node scripts/content/en/import-tatoeba.ts --eng eng_sentences_detailed.tsv \
//     --vie vie_sentences_detailed.tsv --links vie-eng_links.tsv --words words.tsv \
//     --out sentences.json [--per-word 3] [--max-words 8]
import { readFileSync } from 'node:fs'
import { args, tsvRows, writeJson } from '../lib/io.ts'
import { parseEnglishWords } from './import-wiktionary.ts'

export interface EnglishSentenceCandidate {
  key: string
  text: string
  translationVi: string
  sourceRef: string
  sourceAuthor: string
  translationAuthor: string
  forWord: string
}

/** Lower-case words of a sentence, punctuation dropped, apostrophes kept (don't). */
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .split(/[^a-z']+/)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter(Boolean)
}

/** Whether the sentence holds the word (or phrase) as whole words. */
export function holds(text: string, written: string): boolean {
  const s = ` ${words(text).join(' ')} `
  return s.includes(` ${words(written).join(' ')} `)
}

/** A sentence a beginner can use: ends like a sentence, plain letters, few words. */
export function usable(text: string, maxWords: number): boolean {
  return (
    /^[A-Z][A-Za-z0-9 ,'’?!.-]*[.?!]$/.test(text) &&
    words(text).length <= maxWords &&
    !/\b(Tom|Mary)\b/.test(text) // Tatoeba's stock names say nothing about the learner
  )
}

if (import.meta.main) {
  const a = args(['eng', 'vie', 'links', 'words', 'out'])
  const perWord = Number(a['per-word'] ?? 3)
  const maxWords = Number(a['max-words'] ?? 8)
  const wanted = parseEnglishWords(readFileSync(a.words, 'utf8'))

  const vie = new Map<string, { text: string; author: string }>()
  for await (const [id, , text, author] of tsvRows(a.vie)) {
    if (author && author !== '\\N') vie.set(id, { text, author })
  }
  const vieOfEng = new Map<string, string>()
  for await (const [vieId, engId] of tsvRows(a.links)) {
    if (vie.has(vieId) && !vieOfEng.has(engId)) vieOfEng.set(engId, vieId)
  }

  const found = new Map<string, EnglishSentenceCandidate[]>(wanted.map((w) => [w.key, []]))
  for await (const [id, , text, author] of tsvRows(a.eng)) {
    const vieId = vieOfEng.get(id)
    if (!vieId || !author || author === '\\N' || !usable(text, maxWords)) continue
    for (const w of wanted) {
      if (!holds(text, w.written)) continue
      found.get(w.key)!.push({
        key: `en.sentence.tatoeba-${id}`,
        text,
        translationVi: vie.get(vieId)!.text,
        sourceRef: id,
        sourceAuthor: author,
        translationAuthor: vie.get(vieId)!.author,
        forWord: w.key,
      })
    }
  }

  const used = new Set<string>()
  const items: EnglishSentenceCandidate[] = []
  for (const w of wanted) {
    const shortest = found
      .get(w.key)!
      .filter((s) => !used.has(s.key))
      .sort((x, y) => words(x.text).length - words(y.text).length)
      .slice(0, perWord)
    for (const s of shortest) {
      used.add(s.key)
      items.push(s)
    }
  }
  writeJson(a.out, { kind: 'sentence', source: 'tatoeba', items })
  console.log(`${items.length} sentences for ${wanted.length} words → ${a.out}`)
}
