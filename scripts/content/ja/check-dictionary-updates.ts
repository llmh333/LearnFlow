// Tells which words and kanji of the Japanese content changed in the latest JMdict / KANJIDIC2, as
// their licence asks apps to keep up to date. It compares the entries the content uses with a
// snapshot of the last ones checked and never edits content: meanings are reviewed by hand.
// Sources: https://github.com/scriptin/jmdict-simplified, CC BY-SA 4.0, © EDRDG.
//
//   node scripts/content/ja/check-dictionary-updates.ts --jmdict jmdict-eng.json \
//     --kanjidic kanjidic2-en.json --report report.md [--update yes]
// --update yes: store the new entries as the snapshot, once the report has been dealt with.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { args, readJson, writeJson } from '../lib/io.ts'

const CONTENT = join(import.meta.dirname, '../../../backend/src/main/resources/content/ja')
const SNAPSHOT = join(import.meta.dirname, '../data/ja-dictionary-snapshot.json')

/** One content item that came from a dictionary. */
export interface Used {
  key: string
  source: string
  /** The JMdict id, or the kanji itself. */
  ref: string
  written: string | null
  reading: string | null
}

/** What a dictionary says about one entry: a name for each part and its text. */
export type Entry = Record<string, string>

interface JmdictWord {
  id: string
  kanji: { text: string }[]
  kana: { text: string }[]
  sense: { partOfSpeech: string[]; gloss: { text: string }[] }[]
}
interface KanjidicCharacter {
  literal: string
  misc: { strokeCounts: number[] }
  readingMeaning: {
    groups: { readings: { type: string; value: string }[]; meanings: { lang: string; value: string }[] }[]
  } | null
}

/** The items of a content file with `source: jmdict` or `kanjidic2`; fields sit one per line. */
export function usedItems(yaml: string): Used[] {
  const items: Record<string, string>[] = []
  for (const line of yaml.split(/\r?\n/)) {
    const field = /^\s*(- )?(\w+):\s*"?([^"]*?)"?\s*$/.exec(line)
    if (!field) continue
    if (field[1] && field[2] === 'key') items.push({})
    items.at(-1) && (items.at(-1)![field[2]] ??= field[3])
  }
  return items
    .filter((i) => i.source === 'jmdict' || i.source === 'kanjidic2')
    .map((i) => ({
      key: i.key,
      source: i.source,
      ref: i.source === 'jmdict' ? i.sourceRef : i.character,
      written: i.written ?? null,
      reading: i.reading ?? null,
    }))
}

export function wordEntry(w: JmdictWord): Entry {
  return {
    written: w.kanji.map((k) => k.text).join('、'),
    reading: w.kana.map((k) => k.text).join('、'),
    senses: w.sense
      .map((s, i) => `${i + 1}. (${s.partOfSpeech.join(', ')}) ${s.gloss.map((g) => g.text).join(', ')}`)
      .join(' '),
  }
}

export function kanjiEntry(c: KanjidicCharacter): Entry {
  const groups = c.readingMeaning?.groups ?? []
  const readings = (type: string) =>
    groups.flatMap((g) => g.readings.filter((r) => r.type === type).map((r) => r.value)).join('、')
  return {
    on: readings('ja_on'),
    kun: readings('ja_kun'),
    meanings: groups
      .flatMap((g) => g.meanings.filter((m) => m.lang === 'en').map((m) => m.value))
      .join(', '),
    strokes: String(c.misc.strokeCounts[0]),
  }
}

/** One line per thing to look at; empty when the content is up to date. */
export function changes(
  used: Used[],
  before: Record<string, Entry>,
  now: Record<string, Entry>,
): string[] {
  const lines: string[] = []
  for (const item of used) {
    const entry = now[item.ref]
    if (!entry) {
      lines.push(`- \`${item.key}\` (${item.ref}): no longer in ${item.source}`)
      continue
    }
    for (const field of ['written', 'reading'] as const) {
      // Counters and units are written with a wave dash (～時); JMdict lists them without.
      const ours = item[field]?.replace(/^[～〜]/, '')
      if (item.source === 'jmdict' && ours && !entry[field].split('、').includes(ours)) {
        lines.push(`- \`${item.key}\` (${item.ref}): ${field} ${ours} is not in the entry (${entry[field]})`)
      }
    }
    const old = before[item.ref]
    if (!old) continue
    for (const [part, text] of Object.entries(entry)) {
      if (old[part] !== text) {
        lines.push(`- \`${item.key}\` (${item.ref}) ${part}:\n  - before: ${old[part] || '–'}\n  - now: ${text || '–'}`)
      }
    }
  }
  return lines
}

if (import.meta.main) {
  const a = args(['jmdict', 'kanjidic', 'report'])
  const used = readdirSync(CONTENT, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.yaml'))
    .sort()
    .flatMap((f) => usedItems(readFileSync(join(CONTENT, f), 'utf8')))
  // An empty list would report "no changes" for ever if the content format changed.
  if (used.length === 0) throw new Error(`No dictionary items found in ${CONTENT}`)
  const refs = new Set(used.map((u) => u.ref))

  const jmdict = readJson<{ dictDate: string; words: JmdictWord[] }>(a.jmdict)
  const kanjidic = readJson<{ characters: KanjidicCharacter[] }>(a.kanjidic)
  const now: Record<string, Entry> = Object.fromEntries([
    ...jmdict.words.filter((w) => refs.has(w.id)).map((w) => [w.id, wordEntry(w)]),
    ...kanjidic.characters.filter((c) => refs.has(c.literal)).map((c) => [c.literal, kanjiEntry(c)]),
  ])
  const snapshot = existsSync(SNAPSHOT)
    ? readJson<{ dictDate: string; entries: Record<string, Entry> }>(SNAPSHOT)
    : { dictDate: 'none', entries: {} }

  const lines = changes(used, snapshot.entries, now)
  writeFileSync(a.report, lines.length ? lines.join('\n') + '\n' : '')
  console.log(
    `${used.length} items, dictionary ${snapshot.dictDate} → ${jmdict.dictDate}: ${lines.length} to look at`,
  )
  if (a.update === 'yes') writeJson(SNAPSHOT, { dictDate: jmdict.dictDate, entries: now })
}
