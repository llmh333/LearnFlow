// English words from Wiktionary (via the kaikki.org wiktextract pages): the US IPA, the part of
// speech, the irregular forms and a short English gloss, plus the CEFR-J level when the word is on
// that list (D71, D72). Wiktionary is CC BY-SA 4.0: the source is credited on every item.
//
// Download the per-word pages first (skips files already there):
//   node scripts/content/en/import-wiktionary.ts --fetch <dir> --words words.tsv
// Then build the candidates:
//   node scripts/content/en/import-wiktionary.ts --dir <dir> --words words.tsv \
//     [--cefrj cefrj-vocabulary-profile-1.5.csv] [--fix fixes.tsv] --out words.json
//
// fixes.tsv: key<TAB>IPA<TAB>forms (a|b)<TAB>level — hand corrections, any column may be empty:
// a strong (citation) form where Wiktionary lists the weak one first, a US transcription where it
// only has the British one, the forms it misses (am, are), a level for words CEFR-J does not list.
//
// words.tsv: key<TAB>written<TAB>part of speech (as in the content: noun, verb, adjective, …; several
// with |, the first one is the one looked up: adjective|noun).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { args, writeJson } from '../lib/io.ts'

export interface EnglishWordRequest {
  key: string
  written: string
  partOfSpeech: string
}

export interface Sound {
  ipa?: string
  tags?: string[]
}

export interface Entry {
  word: string
  pos: string
  lang_code?: string
  sounds?: Sound[]
  forms?: { form: string; tags?: string[] }[]
  senses?: { glosses?: string[]; tags?: string[] }[]
}

export interface EnglishWordCandidate {
  key: string
  written: string
  reading: string | null
  partOfSpeech: string[]
  forms: string[]
  meaningsEn: string[]
  level: string | null
  sourceRef: string
  problems: string[]
}

/** The same characters `EnglishRules.isValidReading` accepts. */
export const IPA = /^[a-zæðŋθɐ-ʯˈˌːˑ.\u0300-\u036F ]+$/u

/** Our part-of-speech names → wiktextract's. */
const WIKTIONARY_POS: Record<string, string[]> = {
  noun: ['noun'],
  verb: ['verb'],
  adjective: ['adj'],
  adverb: ['adv'],
  pronoun: ['pron'],
  determiner: ['det', 'article'],
  preposition: ['prep'],
  conjunction: ['conj'],
  interjection: ['intj'],
  phrase: ['phrase', 'intj'],
  'proper noun': ['name'],
  number: ['num'],
}

export function parseEnglishWords(tsv: string): EnglishWordRequest[] {
  return tsv
    .split('\n')
    .filter((l) => l.trim() && !l.startsWith('#'))
    .map((l) => {
      const [key, written, partOfSpeech] = l.split('\t').map((c) => c.trim())
      return { key, written, partOfSpeech }
    })
}

/** kaikki.org's page for a word: first letter, first two letters, the word. */
export function pageUrl(written: string): string {
  const chars = Array.from(written)
  const first = chars[0]
  const two = chars.slice(0, 2).join('')
  return `https://kaikki.org/dictionary/English/meaning/${[first, two, written]
    .map(encodeURIComponent)
    .join('/')}.jsonl`
}

export const fileName = (written: string) => written.replace(/[^A-Za-z0-9'-]+/g, '_') + '.jsonl'

/**
 * The US phonemic transcription, slashes and optional sounds `( )` removed: General American or US
 * first, else the first phonemic one. Phonetic `[ ]` transcriptions are skipped.
 */
export function usIpa(sounds: Sound[]): string | null {
  const phonemic = sounds.filter((s) => s.ipa?.startsWith('/'))
  const us = phonemic.find((s) => s.tags?.some((t) => t === 'General-American' || t === 'US'))
  const chosen = (us ?? phonemic[0])?.ipa
  if (!chosen) return null
  return normalizeIpa(chosen.split(/,\s*/)[0].replace(/^\/|\/$/g, '').replace(/\([^)]*\)/g, ''))
}

/**
 * One broad style for every word, so learners see the same symbol for the same sound: no syllable
 * dots, length marks, non-syllabic marks or tie bars, as the General American transcriptions of
 * Wiktionary mostly are.
 */
export function normalizeIpa(ipa: string): string {
  return ipa
    .replace(/[.ː\u032F\u0361]/gu, '')
    // Wiktionary writes the vowels of "for" and "turn" both ways.
    .replace(/oɹ/g, 'ɔɹ')
    .replace(/ɜɹ/g, 'ɝ')
    .trim()
}

export interface Fix {
  reading?: string
  forms?: string[]
  level?: string
}

/** fixes.tsv → key → fix; empty columns change nothing. */
export function parseFixes(tsv: string): Map<string, Fix> {
  const out = new Map<string, Fix>()
  for (const line of tsv.split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue
    const [key, reading, forms, level] = line.split('\t').map((c) => c?.trim() ?? '')
    out.set(key, {
      reading: reading || undefined,
      forms: forms ? forms.split('|').map((f) => f.trim()) : undefined,
      level: level || undefined,
    })
  }
  return out
}

function regularPlural(w: string): string[] {
  if (/(s|x|z|ch|sh)$/.test(w)) return [w + 'es']
  if (/[^aeiou]y$/.test(w)) return [w.slice(0, -1) + 'ies']
  return [w + 's', w + 'es']
}

function regularVerb(w: string): string[] {
  const last = w.at(-1) ?? ''
  const doubled = w + last
  const stem = w.endsWith('e') ? w.slice(0, -1) : w
  const y = /[^aeiou]y$/.test(w) ? w.slice(0, -1) : null
  return [
    ...regularPlural(w),
    stem + 'ed',
    doubled + 'ed',
    stem + 'ing',
    doubled + 'ing',
    ...(y ? [y + 'ied', y + 'ies'] : []),
    w.endsWith('ie') ? w.slice(0, -2) + 'ying' : '',
  ]
}

/**
 * Inflected forms the rules of `EnglishRules.inflections` would not produce (went, children), so
 * the content lists them. Comparative forms and archaic or nonstandard ones are left out.
 */
export function irregularForms(written: string, pos: string, entry: Entry): string[] {
  const w = written.toLowerCase()
  const wanted =
    pos === 'noun' ? ['plural'] : pos === 'verb' ? ['past', 'participle', 'third-person'] : []
  if (wanted.length === 0) return []
  const regular = new Set(pos === 'noun' ? regularPlural(w) : regularVerb(w))
  const out = new Set<string>()
  for (const f of entry.forms ?? []) {
    const tags = f.tags ?? []
    if (!wanted.some((t) => tags.includes(t))) continue
    if (tags.some((t) => ['archaic', 'obsolete', 'nonstandard', 'dialectal', 'rare'].includes(t))) {
      continue
    }
    const form = f.form.toLowerCase()
    if (form !== w && /^[a-z]+(?:['-][a-z]+)*$/.test(form) && !regular.has(form)) out.add(form)
  }
  return [...out]
}

/** The entry for this word and part of speech, else any English entry of it. */
const mainPos = (word: EnglishWordRequest) => word.partOfSpeech.split('|')[0]

export function pickEntry(entries: Entry[], word: EnglishWordRequest): Entry | undefined {
  const english = entries.filter((e) => e.word === word.written && (e.lang_code ?? 'en') === 'en')
  const wanted = WIKTIONARY_POS[mainPos(word)] ?? [mainPos(word)]
  return english.find((e) => wanted.includes(e.pos)) ?? english[0]
}

/** The lowest CEFR-J level of the word, preferring the same part of speech. */
export function cefrjLevel(csv: string, word: EnglishWordRequest): string | null {
  const rows = csv
    .split('\n')
    .slice(1)
    .map((l) => l.split(','))
    .filter(([head]) => head?.split('/').some((h) => h.toLowerCase() === word.written.toLowerCase()))
  const samePos = rows.filter(([, pos]) => pos === mainPos(word))
  const levels = (samePos.length ? samePos : rows).map(([, , level]) => level).sort()
  return levels[0] ?? null
}

export function toEnglishCandidate(
  word: EnglishWordRequest,
  entries: Entry[],
  csv: string | null,
  fix: Fix = {},
): EnglishWordCandidate {
  const problems: string[] = []
  const entry = pickEntry(entries, word)
  if (!entry) problems.push('not in Wiktionary')
  // Sounds are often only on one entry of the page (the first etymology).
  const sounds = entry?.sounds?.length
    ? entry.sounds
    : (entries.find((e) => e.word === word.written && e.sounds?.length)?.sounds ?? [])
  const reading = fix.reading ?? usIpa(sounds)
  if (!reading) problems.push('no IPA')
  else if (!IPA.test(reading)) problems.push(`IPA has characters EnglishRules rejects: ${reading}`)
  const listed = csv ? cefrjLevel(csv, word) : null
  const level = fix.level ?? listed
  if (csv && level?.toUpperCase() !== 'A1') problems.push(`CEFR-J level ${level ?? 'none'}`)
  const gloss = entry?.senses?.find((s) => s.glosses?.length)?.glosses?.at(-1)
  return {
    key: word.key,
    written: word.written,
    reading,
    partOfSpeech: word.partOfSpeech.split('|'),
    forms: fix.forms ?? (entry ? irregularForms(word.written, mainPos(word), entry) : []),
    meaningsEn: gloss ? [gloss] : [],
    level: level?.toLowerCase() ?? null,
    sourceRef: `wiktionary:${word.written}`,
    problems,
  }
}

const parseJsonl = (text: string): Entry[] =>
  text
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l) as Entry)

if (import.meta.main) {
  const a = args(['words'])
  const words = parseEnglishWords(readFileSync(a.words, 'utf8'))
  if (a.fetch) {
    mkdirSync(a.fetch, { recursive: true })
    for (const w of words) {
      const path = join(a.fetch, fileName(w.written))
      if (existsSync(path)) continue
      const res = await fetch(pageUrl(w.written))
      if (!res.ok) {
        console.warn(`${w.written}: HTTP ${res.status}`)
        continue
      }
      writeFileSync(path, await res.text())
      await new Promise((r) => setTimeout(r, 300)) // be gentle with kaikki.org
    }
    console.log(`pages in ${a.fetch}`)
  } else {
    if (!a.dir || !a.out) throw new Error('Missing: --dir and --out (or --fetch)')
    const csv = a.cefrj ? readFileSync(a.cefrj, 'utf8') : null
    const fixes = a.fix ? parseFixes(readFileSync(a.fix, 'utf8')) : new Map<string, Fix>()
    const items = words.map((w) => {
      const path = join(a.dir, fileName(w.written))
      const entries = existsSync(path) ? parseJsonl(readFileSync(path, 'utf8')) : []
      return toEnglishCandidate(w, entries, csv, fixes.get(w.key))
    })
    writeJson(a.out, { kind: 'word', source: 'wiktionary', items })
    for (const c of items.filter((c) => c.problems.length)) {
      console.warn(`${c.key}: ${c.problems.join('; ')}`)
    }
    console.log(`${items.length} words → ${a.out}`)
  }
}
