/**
 * Numbers as speech recognition writes them (21, 7:30, $30, 7時, 1,200円) turned back into the words
 * the sentences are written with. Pure.
 */

const ONES =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  )
const TENS = 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const IRREGULAR_ORDINALS: Record<string, string> = {
  one: 'first',
  two: 'second',
  three: 'third',
  five: 'fifth',
  eight: 'eighth',
  nine: 'ninth',
  twelve: 'twelfth',
}

/** 0–9999; a year is read as a plain number. */
function cardinal(n: number): string {
  if (n < 20) return ONES[n]
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : '')
  const [size, unit] = n < 1000 ? [100, 'hundred'] : [1000, 'thousand']
  return `${cardinal(Math.floor(n / size))} ${unit}` + (n % size ? ` ${cardinal(n % size)}` : '')
}

function ordinal(n: number): string {
  const words = cardinal(n).split(' ')
  const last = words.pop()!
  return [...words, IRREGULAR_ORDINALS[last] ?? last.replace(/y$/, 'ie') + 'th'].join(' ')
}

const MONTH =
  'january|february|march|april|may|june|july|august|september|october|november|december'

/** English: "$30" → "thirty dollars", "7:00" → "seven o'clock", "June 10(th)" → "june tenth". */
export function spellEnglishNumbers(text: string): string {
  return text
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/\$(\d{1,4})(?!\.?\d)/g, (_, n: string) => `${n} ${n === '1' ? 'dollar' : 'dollars'}`)
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h: string, m: string) =>
      m === '00' ? `${h} o'clock` : `${h} ${Number(m)}`,
    )
    .replace(new RegExp(`\\b(${MONTH}) (\\d{1,2})\\b(?!:)`, 'gi'), (_, month: string, d: string) =>
      [month, ordinal(Number(d))].join(' '),
    )
    .replace(/(?<![\d.])(\d{1,4})(?:st|nd|rd|th)\b/gi, (_, n: string) => ordinal(Number(n)))
    .replace(/(?<![\d.])\d{1,4}(?![\d.]\d|\d)/g, (n) => cardinal(Number(n)))
    .replace(/\ba (?=hundred|thousand)/gi, 'one ')
}

/** The words that say a number, to tell a wrong number from any other wrong word. */
export const ENGLISH_NUMBERS = new Set([
  ...ONES,
  ...TENS,
  'hundred',
  'thousand',
  ...Array.from({ length: 99 }, (_, i) => ordinal(i + 1)).flatMap((w) => w.split(' ')),
])

const HAN = '零一二三四五六七八九'

/** 0–99,999,999 in han numerals. A leading 一 is said before 百 and 千 in Chinese, not in Japanese. */
function hanNumber(n: number, code: 'ja' | 'zh'): string {
  if (n === 0) return HAN[0]
  if (n >= 10_000) {
    const rest = n % 10_000
    return hanNumber(Math.floor(n / 10_000), code) + '万' + (rest ? hanNumber(rest, code) : '')
  }
  let out = ''
  let gap = false
  for (const [size, unit] of [
    [1000, '千'],
    [100, '百'],
    [10, '十'],
    [1, ''],
  ] as const) {
    const digit = Math.floor(n / size) % 10
    if (digit === 0) {
      gap = out !== ''
      continue
    }
    if (gap && code === 'zh') out += HAN[0]
    gap = false
    const silent = digit === 1 && unit !== '' && (code === 'ja' || (unit === '十' && out === ''))
    out += (silent ? '' : HAN[digit]) + unit
  }
  return out
}

/** How 一 to 十 are read in Japanese, alone and before a counter. */
export const KANA_DIGITS: Record<string, string[]> = {
  一: ['いち', 'いっ', 'ひと'],
  二: ['に', 'ふた', 'ふつ'],
  三: ['さん', 'みっ'],
  四: ['よん', 'よっ', 'よ', 'し'],
  五: ['ご', 'いつ'],
  六: ['ろく', 'ろっ', 'むっ', 'むい'],
  七: ['なな', 'しち', 'なの'],
  八: ['はち', 'はっ', 'やっ', 'よう'],
  九: ['きゅう', 'く', 'ここの'],
  十: ['じゅう', 'じゅっ', 'じっ', 'とお'],
}

/** Every han numeral, 两 and 半 aside. */
export const HAN_NUMERALS = /[零一二三四五六七八九十百千万两]/u

/**
 * Japanese and Chinese: every way the digits can be read out, best guess first. In Chinese 2 is 两
 * before a measure word and 二 elsewhere, and 123 may be three numbers counted in a row; the sentence
 * tells which one was meant.
 */
export function spellHanNumbers(text: string, code: 'ja' | 'zh'): string[] {
  const ascii = text
    .replace(/[０-９：，]/gu, (c) => String.fromCodePoint(c.codePointAt(0)! - 0xfee0))
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
  if (!/\d/.test(ascii)) return [ascii]
  const spell = (read: (digits: string) => string) => ascii.replace(/\d{1,8}/g, read)
  const whole = spell((d) => hanNumber(Number(d), code))
  if (code === 'ja') return [whole]
  return [
    ...new Set([
      whole,
      spell((d) => (d === '2' ? '两' : hanNumber(Number(d), code))),
      spell((digits) => digits.replace(/10|\d/g, (d) => (d === '10' ? '十' : HAN[Number(d)]))),
    ]),
  ]
}
