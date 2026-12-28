/**
 * Furigana in bracket form (D45): `先生[せんせい]はあそこよ。` puts せんせい over 先生. The annotated run
 * is the characters just before `[` that are not kana, spaces or punctuation (kanji, 々, Latin,
 * digits), so okurigana stays outside. The backend checks the format when content is imported, so
 * a string that does not parse is shown as plain text rather than failing.
 */

/** A piece of a sentence; `reading` is set on annotated runs only. */
export interface Segment {
  text: string
  reading: string | null
}

function isKana(ch: string): boolean {
  const c = ch.codePointAt(0)!
  return (c >= 0x3041 && c <= 0x309f) || (c >= 0x30a0 && c <= 0x30ff)
}

function isPunctuationOrSpace(ch: string): boolean {
  if (/\s/u.test(ch)) return true
  const c = ch.codePointAt(0)!
  // 々 〆 〇 count as kanji; the rest of the CJK symbols block (。、「」) is punctuation.
  if (c >= 0x3005 && c <= 0x3007) return false
  return (c >= 0x3000 && c <= 0x303f) || (c >= 0xff01 && c <= 0xff0f) || /\p{P}/u.test(ch)
}

function annotatable(ch: string): boolean {
  return !isKana(ch) && !isPunctuationOrSpace(ch)
}

/** Splits furigana into plain and annotated segments; null when the brackets do not parse. */
export function parseFurigana(furigana: string): Segment[] | null {
  const segments: Segment[] = []
  let plain = ''
  let i = 0
  while (i < furigana.length) {
    const ch = furigana[i]
    if (ch === ']') return null
    if (ch !== '[') {
      plain += ch
      i++
      continue
    }
    const close = furigana.indexOf(']', i)
    if (close < 0) return null
    const reading = furigana.slice(i + 1, close)
    const chars = Array.from(plain)
    let start = chars.length
    while (start > 0 && annotatable(chars[start - 1])) start--
    const base = chars.slice(start).join('')
    if (base === '' || reading === '') return null
    const before = chars.slice(0, start).join('')
    if (before) segments.push({ text: before, reading: null })
    segments.push({ text: base, reading })
    plain = ''
    i = close + 1
  }
  if (plain) segments.push({ text: plain, reading: null })
  return segments
}

/** Segments of a sentence: from its furigana, or the whole text unannotated. */
export function sentenceSegments(text: string, furigana: string | null | undefined): Segment[] {
  const parsed = furigana ? parseFurigana(furigana) : null
  return parsed && parsed.map((s) => s.text).join('') === text ? parsed : [{ text, reading: null }]
}

/** Where the hiragana of a piece ends: before the next word (and its お), ください, or a stop. */
const END = String.raw`(?=お?[^\p{sc=Hiragana}\p{P}\s]|ください|[\p{P}\s]|$)`
/**
 * One piece: a kanji or katakana word, with an お/ご before it and either the particle right after
 * it or its kana ending (食べます, 三つ); or the hiragana between two such words. です stays apart.
 */
const PIECE = new RegExp(
  String.raw`(?:[おご]?[^\p{sc=Hiragana}\p{P}\s]+(?:[はがをもにへとの]|(?!です|でし|だ|ください|お[^\p{sc=Hiragana}\p{P}\s])\p{sc=Hiragana}+?${END})?|\p{sc=Hiragana}+?${END})[\p{P}\s]*`,
  'gu',
)

/**
 * Pieces for building a sentence back (D48): whole words with their particle, commas kept on the
 * piece before. The sentence-final stop is dropped (it is shown with the answer). Kana-only
 * sentences may come back as a single piece.
 */
export function sentencePieces(text: string): string[] {
  return text.replace(/[。！？!?.]+$/u, '').match(PIECE) ?? []
}
