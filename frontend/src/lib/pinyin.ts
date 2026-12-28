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
