/**
 * Romaji → hiragana for the kana typing answer (D26), plus the normalisation used to compare an
 * answer with a reading. Accepts Hepburn and Kunrei spellings (shi/si, tsu/tu, ji/zi, chi/ti).
 * Pure functions, no dependency.
 */

const TABLE: Record<string, string> = {
  a: 'あ',
  i: 'い',
  u: 'う',
  e: 'え',
  o: 'お',
  ka: 'か',
  ki: 'き',
  ku: 'く',
  ke: 'け',
  ko: 'こ',
  ga: 'が',
  gi: 'ぎ',
  gu: 'ぐ',
  ge: 'げ',
  go: 'ご',
  sa: 'さ',
  shi: 'し',
  si: 'し',
  su: 'す',
  se: 'せ',
  so: 'そ',
  za: 'ざ',
  ji: 'じ',
  zi: 'じ',
  zu: 'ず',
  ze: 'ぜ',
  zo: 'ぞ',
  ta: 'た',
  chi: 'ち',
  ti: 'ち',
  tsu: 'つ',
  tu: 'つ',
  te: 'て',
  to: 'と',
  da: 'だ',
  di: 'ぢ',
  du: 'づ',
  de: 'で',
  do: 'ど',
  na: 'な',
  ni: 'に',
  nu: 'ぬ',
  ne: 'ね',
  no: 'の',
  ha: 'は',
  hi: 'ひ',
  fu: 'ふ',
  hu: 'ふ',
  he: 'へ',
  ho: 'ほ',
  ba: 'ば',
  bi: 'び',
  bu: 'ぶ',
  be: 'べ',
  bo: 'ぼ',
  pa: 'ぱ',
  pi: 'ぴ',
  pu: 'ぷ',
  pe: 'ぺ',
  po: 'ぽ',
  ma: 'ま',
  mi: 'み',
  mu: 'む',
  me: 'め',
  mo: 'も',
  ya: 'や',
  yu: 'ゆ',
  yo: 'よ',
  ra: 'ら',
  ri: 'り',
  ru: 'る',
  re: 'れ',
  ro: 'ろ',
  wa: 'わ',
  wo: 'を',
  nn: 'ん',
  "n'": 'ん',
  kya: 'きゃ',
  kyu: 'きゅ',
  kyo: 'きょ',
  gya: 'ぎゃ',
  gyu: 'ぎゅ',
  gyo: 'ぎょ',
  sha: 'しゃ',
  shu: 'しゅ',
  sho: 'しょ',
  sya: 'しゃ',
  syu: 'しゅ',
  syo: 'しょ',
  ja: 'じゃ',
  ju: 'じゅ',
  jo: 'じょ',
  jya: 'じゃ',
  jyu: 'じゅ',
  jyo: 'じょ',
  zya: 'じゃ',
  zyu: 'じゅ',
  zyo: 'じょ',
  cha: 'ちゃ',
  chu: 'ちゅ',
  cho: 'ちょ',
  tya: 'ちゃ',
  tyu: 'ちゅ',
  tyo: 'ちょ',
  nya: 'にゃ',
  nyu: 'にゅ',
  nyo: 'にょ',
  hya: 'ひゃ',
  hyu: 'ひゅ',
  hyo: 'ひょ',
  bya: 'びゃ',
  byu: 'びゅ',
  byo: 'びょ',
  pya: 'ぴゃ',
  pyu: 'ぴゅ',
  pyo: 'ぴょ',
  mya: 'みゃ',
  myu: 'みゅ',
  myo: 'みょ',
  rya: 'りゃ',
  ryu: 'りゅ',
  ryo: 'りょ',
  fa: 'ふぁ',
  fi: 'ふぃ',
  fe: 'ふぇ',
  fo: 'ふぉ',
  thi: 'てぃ',
  dhi: 'でぃ',
  she: 'しぇ',
  je: 'じぇ',
  che: 'ちぇ',
  xa: 'ぁ',
  xi: 'ぃ',
  xu: 'ぅ',
  xe: 'ぇ',
  xo: 'ぉ',
  xtsu: 'っ',
  xtu: 'っ',
  xya: 'ゃ',
  xyu: 'ゅ',
  xyo: 'ょ',
  '-': 'ー',
}

const MAX_TOKEN = 4
const VOWELS = 'aiueo'

/** Converts as much as it can; anything it cannot read (kana, digits, unfinished input) stays. */
export function romajiToKana(input: string): string {
  const text = input.toLowerCase()
  let out = ''
  let i = 0
  while (i < text.length) {
    const c = text[i]
    const next = text[i + 1]
    // Doubled consonant → small っ (but "nn" is ん).
    if (next === c && c !== 'n' && /[bcdfghjkmpqrstvwxyz]/.test(c)) {
      out += 'っ'
      i += 1
      continue
    }
    // "tch" (Hepburn っち).
    if (c === 't' && next === 'c' && text[i + 2] === 'h') {
      out += 'っ'
      i += 1
      continue
    }
    // Lone "n" before a consonant other than y, or at the end → ん.
    if (
      c === 'n' &&
      next !== undefined &&
      !VOWELS.includes(next) &&
      next !== 'y' &&
      // Hepburn "nni" is んに (konnichiwa); せんえん is typed "sen'en".
      (next !== 'n' || (text[i + 2] !== undefined && VOWELS.includes(text[i + 2]))) &&
      next !== "'"
    ) {
      out += 'ん'
      i += 1
      continue
    }
    let matched = false
    for (let len = Math.min(MAX_TOKEN, text.length - i); len > 0; len--) {
      const kana = TABLE[text.slice(i, i + len)]
      if (kana) {
        out += kana
        i += len
        matched = true
        break
      }
    }
    if (!matched) {
      out += input[i]
      i += 1
    }
  }
  return out
}

/** Final "n" is only ん once the learner has finished typing. */
export function finishRomaji(input: string): string {
  return romajiToKana(/n$/i.test(input) ? `${input.slice(0, -1)}nn` : input)
}

const VOWEL_ROWS: [string, string][] = [
  ['あ', 'あかさたなはまやらわがざだばぱぁゃ'],
  ['い', 'いきしちにひみりぎじぢびぴぃ'],
  ['う', 'うくすつぬふむゆるぐずづぶぷぅゅ'],
  ['え', 'えけせてねへめれげぜでべぺぇ'],
  ['お', 'おこそとのほもよろをごぞどぼぽぉょ'],
]

function vowelOf(kana: string | undefined): string {
  return VOWEL_ROWS.find(([, row]) => kana !== undefined && row.includes(kana))?.[0] ?? ''
}

/**
 * Makes two spellings of the same reading equal: katakana → hiragana, the long-vowel mark ー →
 * the vowel it lengthens (コーヒー ≡ こおひい), spaces dropped.
 */
export function normalizeKana(text: string): string {
  const hiragana = Array.from(text.replace(/\s+/g, ''))
    .map((ch) => {
      const code = ch.codePointAt(0)!
      return code >= 0x30a1 && code <= 0x30f6 ? String.fromCodePoint(code - 0x60) : ch
    })
    .join('')
  let out = ''
  for (const ch of hiragana) out += ch === 'ー' ? vowelOf(out.at(-1)) : ch
  return out
}

/** Whether a typed answer (romaji or kana) spells the expected reading. */
export function matchesReading(typed: string, reading: string): boolean {
  const answer = normalizeKana(finishRomaji(typed.trim()))
  return answer.length > 0 && answer === normalizeKana(reading)
}
