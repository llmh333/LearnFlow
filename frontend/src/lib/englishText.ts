/**
 * Text checks for languages written with spaces between words (English, D73, D74). Pure.
 */

const CONTRACTIONS: Record<string, string[]> = {
  "don't": ['do', 'not'],
  "doesn't": ['does', 'not'],
  "didn't": ['did', 'not'],
  "isn't": ['is', 'not'],
  "aren't": ['are', 'not'],
  "wasn't": ['was', 'not'],
  "weren't": ['were', 'not'],
  "can't": ['can', 'not'],
  cannot: ['can', 'not'],
  "won't": ['will', 'not'],
  "i'm": ['i', 'am'],
  "you're": ['you', 'are'],
  "we're": ['we', 'are'],
  "they're": ['they', 'are'],
  "it's": ['it', 'is'],
  "he's": ['he', 'is'],
  "she's": ['she', 'is'],
  "that's": ['that', 'is'],
  "what's": ['what', 'is'],
  "i've": ['i', 'have'],
  "i'll": ['i', 'will'],
  "let's": ['let', 'us'],
}

/** Lower case, curly apostrophes made straight, spaces collapsed, ends trimmed. */
function normalize(text: string): string {
  return text.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim()
}

/**
 * The words of a sentence, lower case, without punctuation, contractions spelled out
 * (`don't` = `do not`, D74).
 */
export function wordsOf(text: string): string[] {
  return normalize(text)
    .replace(/[^\p{L}\p{N}' -]/gu, ' ')
    .split(/[\s-]+/)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter((w) => w.length > 0)
    .flatMap((w) => CONTRACTIONS[w] ?? [w])
}

/** Sounds of thinking that recognition writes down; they are not part of what was said. */
const FILLERS = new Set(['um', 'uh', 'er', 'erm', 'hmm'])

/**
 * Shadowing score (D74, D114): the words of the sentence that were heard, in order (longest common
 * subsequence), out of the longer of the two, so missing, wrong and added words all cost a share.
 */
export function wordOverlapScore(heard: string, expected: string): number {
  const said = wordsOf(heard).filter((w) => !FILLERS.has(w))
  const target = wordsOf(expected)
  if (target.length === 0) return 0
  const row = new Array<number>(said.length + 1).fill(0)
  for (const word of target) {
    let diagonal = 0
    for (let j = 1; j <= said.length; j++) {
      const above = row[j]
      row[j] = word === said[j - 1] ? diagonal + 1 : Math.max(row[j], row[j - 1])
      diagonal = above
    }
  }
  return Math.round((row[said.length] / Math.max(said.length, target.length)) * 100)
}

/**
 * A typed spelling matches (D73) when it is the same word ignoring letter case, spaces at either
 * end and the kind of apostrophe.
 */
export function matchesSpelling(typed: string, answer: string): boolean {
  const t = normalize(typed)
  return t.length > 0 && t === normalize(answer)
}

/** Whether a text is written in latin letters with spaces between words. */
export function isSpacedText(text: string): boolean {
  return /\p{Script=Latin}/u.test(text) && /\s/.test(text.trim())
}

/**
 * Pieces for building a spaced sentence back (D74): its words, punctuation kept on the word before,
 * the final stop dropped (it is shown with the answer).
 */
export function spacedPieces(text: string): string[] {
  return text
    .trim()
    .replace(/[.!?]+$/u, '')
    .split(/\s+/)
    .filter((w) => w.length > 0)
}

/** A typed sentence is right (D74) when it has the same words, whatever the case or punctuation. */
export function sameWords(typed: string, expected: string): boolean {
  const a = wordsOf(typed)
  const b = wordsOf(expected)
  return a.length > 0 && a.length === b.length && a.every((w, i) => w === b[i])
}
