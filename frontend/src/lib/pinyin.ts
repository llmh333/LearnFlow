/**
 * Typing Pinyin (D84): tone marks (nǐ) or tone numbers (ni3) are both accepted, and spaces, case
 * and punctuation do not matter. A syllable without its tone is wrong: the tone is the point.
 */
const MARKED: Record<string, string[]> = {
  a: ['ā', 'á', 'ǎ', 'à'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
}

/** The vowel that carries the mark: a or e, else the o of "ou", else the last vowel. */
function markIndex(syllable: string): number {
  const a = syllable.search(/[ae]/)
  if (a >= 0) return a
  const ou = syllable.indexOf('ou')
  if (ou >= 0) return ou
  let last = -1
  for (let i = 0; i < syllable.length; i++) if ('iouü'.includes(syllable[i])) last = i
  return last
}

/** "ni3 hao3" → "nǐ hǎo"; tone 5 (neutral) and text without numbers are left as they are. */
export function numberedToMarked(text: string): string {
  return text
    .toLowerCase()
    .replace(/([a-züv:]+?)([1-5])/g, (_, raw: string, tone: string) => {
      const syllable = raw.replace(/u:|v/g, 'ü')
      if (tone === '5') return syllable
      const i = markIndex(syllable)
      if (i < 0) return syllable
      return syllable.slice(0, i) + MARKED[syllable[i]][Number(tone) - 1] + syllable.slice(i + 1)
    })
    .normalize('NFC')
}

function squash(text: string): string {
  return numberedToMarked(text.normalize('NFC')).replace(/[\s\p{P}]+/gu, '')
}

export function matchesPinyin(typed: string, answer: string): boolean {
  const t = squash(typed)
  return t !== '' && t === squash(answer)
}

/** The tone (1–4) of a marked vowel, 0 for any other letter. */
function toneOf(letter: string): number {
  for (const marks of Object.values(MARKED)) {
    const at = marks.indexOf(letter)
    if (at >= 0) return at + 1
  }
  return 0
}

const plainLetter = (letter: string) =>
  letter.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '')

/** A syllable in its four tones; empty for more syllables, or for a neutral tone. */
export function toneVariants(reading: string): string[] {
  const letters = Array.from(reading)
  const marked = letters.filter((c) => toneOf(c.toLowerCase()) > 0)
  if (reading.includes(' ') || marked.length !== 1) return []
  const marks = Object.values(MARKED).find((m) => m.includes(marked[0].toLowerCase()))!
  return Array.from(marks.slice(0, 4), (mark) =>
    letters.map((c) => (c === marked[0] ? mark : c)).join(''),
  )
}

/**
 * Pinyin typed from hearing a sentence: the dictionary tones, or the tones as they are said in a row
 * (D114): 3+3 is said 2+3 (nǐ hǎo → ní hǎo), 不 before tone 4 is bú, 一 is yí before tone 4 and yì
 * before the others. Any other tone is still wrong.
 */
export function matchesSpokenPinyin(typed: string, answer: string): boolean {
  const t = squash(typed)
  const a = squash(answer)
  if (t === '' || t.length !== a.length) return false
  const letters = Array.from(a)
  return Array.from(t).every((letter, i) => {
    const expected = letters[i]
    if (letter === expected) return true
    if (plainLetter(letter) !== plainLetter(expected)) return false
    const next =
      letters
        .slice(i + 1)
        .map(toneOf)
        .find((tone) => tone > 0) ?? 0
    const said = toneOf(letter)
    if (toneOf(expected) === 3) return said === 2 && next === 3
    if (expected === 'ù' && letters[i - 1] === 'b') return said === 2 && next === 4
    if (expected === 'ī' && letters[i - 1] === 'y')
      return (said === 2 && next === 4) || (said === 4 && next > 0 && next < 4)
    return false
  })
}

/** Words of a Chinese sentence for building it back; punctuation stays on the word before. */
export function chinesePieces(text: string): string[] {
  const pieces: string[] = []
  const words = new Intl.Segmenter('zh', { granularity: 'word' })
  for (const { segment, isWordLike } of words.segment(text.replace(/[。！？]+$/u, ''))) {
    if (isWordLike || pieces.length === 0) pieces.push(segment)
    else pieces[pieces.length - 1] += segment
  }
  return pieces
}
