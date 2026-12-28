// Run: node --test scripts/content/scripts.test.ts  (pure functions only; no source files needed)
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { kunyomi, select } from './ja/import-kanjidic.ts'
import { lookup, parseWords, pos, toCandidate } from './ja/import-jmdict.ts'
import { changes, usedItems, wordEntry } from './ja/check-dictionary-updates.ts'
import { needle, pick } from './ja/import-tatoeba.ts'
import { toYamlItem } from './enrich-ai.ts'
import { holds, usable } from './en/import-tatoeba.ts'
import {
  IPA,
  cefrjLevel,
  irregularForms,
  pageUrl,
  parseFixes,
  pickEntry,
  usIpa,
} from './en/import-wiktionary.ts'
import { section } from './lib/yaml.ts'

test('kunyomi marks okurigana and drops affix dashes', () => {
  assert.equal(kunyomi('まな.ぶ'), 'まな(ぶ)')
  assert.equal(kunyomi('-ごと'), 'ごと')
  assert.equal(kunyomi('ひと'), 'ひと')
})

test('select maps N5 to the old JLPT level 4, most frequent first', () => {
  const ch = (literal: string, jlptLevel: number, frequency: number) => ({
    literal,
    misc: { strokeCounts: [1], jlptLevel, frequency },
    readingMeaning: { groups: [{ readings: [{ type: 'vietnam', value: 'Học' }], meanings: [] }] },
  })
  const out = select([ch('学', 4, 63), ch('日', 4, 1), ch('漢', 2, 1)], 'N5')
  assert.deepEqual(out.map((k) => k.character), ['日', '学'])
  assert.deepEqual(out[0].hanViet, ['HỌC'])
  assert.throws(() => select([], 'N3'))
})

test('lookup needs the same written form and reading, common entries first', () => {
  const entry = (id: string, kanji: string, kana: string, common: boolean) => ({
    id,
    kanji: kanji ? [{ text: kanji, common }] : [],
    kana: [{ text: kana, common }],
    sense: [{ partOfSpeech: ['n', 'vs'], gloss: [{ text: 'study' }] }],
  })
  const entries = [entry('1', '勉強', 'べんきょう', false), entry('2', '勉強', 'べんきょう', true)]
  const [word] = parseWords('ja.word.benkyou\t勉強\tべんきょう\tN5')
  assert.equal(lookup(entries, word)?.id, '2')
  assert.equal(lookup(entries, { ...word, reading: 'べんきょ' }), undefined)
  assert.deepEqual(toCandidate(word, entries[1]).partOfSpeech, ['noun', 'suru verb'])
  assert.equal(pos('v5k'), 'godan verb')
})

test('tatoeba picks translated, then shorter sentences', () => {
  const s = (id: string, text: string) => ({ id, text, author: 'a' })
  const picked = pick([s('1', '長い文です。'), s('2', '短い。'), s('3', 'もっと長い文。')], new Map([['3', 'x']]), 2)
  assert.deepEqual(picked.map((p) => p.id), ['3', '2'])
  assert.equal(needle({ key: 'k', written: '～円', reading: 'えん', level: null }), '円')
})

test('yaml writes reading maps inline and skips empty kinds', () => {
  assert.equal(
    section('characters', [{ key: 'k', readings: { on: ['ガク'], kun: [] } }]),
    'characters:\n  - key: "k"\n    readings: {on: ["ガク"]}\n',
  )
})

test('yaml output quotes strings and skips empty fields', () => {
  const item = toYamlItem('word', 'jmdict', { key: 'ja.word.no', written: null, reading: 'no', meaningsEn: [], partOfSpeech: [], level: 'N5', sourceRef: '1' }, ['không'])
  assert.equal(
    section('words', [item]),
    'words:\n  - key: "ja.word.no"\n    status: "draft"\n    source: "jmdict"\n    sourceRef: "1"\n' +
      '    reading: "no"\n    meaningsVi: ["không"]\n    level: "n5"\n',
  )
})

test('sentence furigana comes from the third --vi value', () => {
  const candidate = { key: 'ja.sentence.t-1', text: '先生はあそこよ。', sourceRef: '1', sourceAuthor: 'a' }
  const item = toYamlItem('sentence', 'tatoeba', candidate, [
    'Thầy ở đằng kia.',
    'せんせいはあそこよ。',
    '先生[せんせい]はあそこよ。',
  ])
  assert.equal(item.reading, 'せんせいはあそこよ。')
  assert.equal((item as { furigana?: string }).furigana, '先生[せんせい]はあそこよ。')
  assert.equal(
    (toYamlItem('sentence', 'tatoeba', candidate, ['Thầy ở đằng kia.']) as { furigana?: string })
      .furigana,
    undefined,
  )
})

test('usIpa prefers General American, drops slashes and optional sounds, one broad style', () => {
  const sounds = [
    { ipa: '/ˈapəl/', tags: ['Received-Pronunciation'] },
    { ipa: '[ˈæpl̩]', tags: ['General-American'] },
    { ipa: '/ˈæp.əl/, /ˈæpl̩/', tags: ['General-American'] },
  ]
  assert.equal(usIpa(sounds), 'ˈæpəl')
  assert.equal(usIpa([{ ipa: '/ˈstjuː.dn̩t/' }]), 'ˈstjudn̩t')
  assert.equal(usIpa([{ ipa: '/ˈhæp(ə)n/' }]), 'ˈhæpn')
  assert.equal(usIpa([{ ipa: '/ˈmoɹnɪŋ/' }]), 'ˈmɔɹnɪŋ')
  assert.equal(usIpa([{ ipa: '/tɜɹn/' }]), 'tɝn')
  assert.equal(usIpa([{ ipa: '[x]' }]), null)
  assert.ok(IPA.test('ˈθæŋk ju'))
  assert.ok(!IPA.test('/ˈsɪti/'))
})

test('irregularForms keeps only forms the regular rules would not make', () => {
  const entry = (forms: [string, string[]][]) => ({
    word: 'x',
    pos: 'x',
    forms: forms.map(([form, tags]) => ({ form, tags })),
  })
  assert.deepEqual(irregularForms('child', 'noun', entry([['children', ['plural']]])), ['children'])
  assert.deepEqual(irregularForms('box', 'noun', entry([['boxes', ['plural']]])), [])
  assert.deepEqual(
    irregularForms('meet', 'verb', entry([['meets', ['third-person']], ['met', ['past']], ['meeting', ['participle', 'present']]])),
    ['met'],
  )
  assert.deepEqual(irregularForms('stop', 'verb', entry([['stopped', ['past']]])), [])
  assert.deepEqual(irregularForms('red', 'adjective', entry([['redder', ['comparative']]])), [])
})

test('pickEntry prefers the same part of speech; cefrjLevel the lowest listed level', () => {
  const entries = [
    { word: 'watch', pos: 'verb' },
    { word: 'watch', pos: 'noun' },
  ]
  assert.equal(pickEntry(entries, { key: 'k', written: 'watch', partOfSpeech: 'noun' })?.pos, 'noun')
  const csv = 'headword,pos,CEFR\nwatch,verb,A1\nwatch,noun,A2\na.m./am,adverb,A1\n'
  assert.equal(cefrjLevel(csv, { key: 'k', written: 'watch', partOfSpeech: 'noun' }), 'A2')
  assert.equal(cefrjLevel(csv, { key: 'k', written: 'am', partOfSpeech: 'verb' }), 'A1')
  assert.equal(cefrjLevel(csv, { key: 'k', written: 'Vietnam', partOfSpeech: 'proper noun' }), null)
})

test('fixes override IPA, forms and level; kaikki page URLs', () => {
  const fixes = parseFixes('# comment\nen.word.be\tbi\tam|is|are\t\nen.word.japan\t\t\ta1\n')
  assert.deepEqual(fixes.get('en.word.be'), { reading: 'bi', forms: ['am', 'is', 'are'], level: undefined })
  assert.deepEqual(fixes.get('en.word.japan'), { reading: undefined, forms: undefined, level: 'a1' })
  assert.equal(
    pageUrl('thank you'),
    'https://kaikki.org/dictionary/English/meaning/t/th/thank%20you.jsonl',
  )
  assert.equal(pageUrl('I'), 'https://kaikki.org/dictionary/English/meaning/I/I/I.jsonl')
})

test('English Tatoeba matching is by whole words; usable sentences are short and plain', () => {
  assert.ok(holds("I'm from Vietnam.", 'from'))
  assert.ok(!holds('A friend of mine.', 'from'))
  assert.ok(holds('Good morning, Lan!', 'good morning'))
  assert.ok(holds("It's red.", 'red'))
  assert.ok(!holds('He sat down.', 'a'))
  assert.ok(usable('My name is Jack.', 8))
  assert.ok(!usable('Tom is my friend.', 8))
  assert.ok(!usable('lowercase start.', 8))
  assert.ok(!usable('One two three four five six seven eight nine.', 8))
})

test('dictionary check reads the items taken from a dictionary, quoted or not', () => {
  const yaml = `words:
  - key: "ja.word.hon"
    source: jmdict
    sourceRef: "1522150"
    written: "本"
    reading: "ほん"
    level: n5
  - key: ja.word.ours
    source: learnflow
    reading: "あの"
characters:
  - key: "ja.kanji.本"
    source: "kanjidic2"
    character: "本"
`
  assert.deepEqual(usedItems(yaml), [
    { key: 'ja.word.hon', source: 'jmdict', ref: '1522150', written: '本', reading: 'ほん' },
    { key: 'ja.kanji.本', source: 'kanjidic2', ref: '本', written: null, reading: null },
  ])
})

test('dictionary check reports changed, removed and mismatching entries only', () => {
  const entry = (gloss: string, kana = 'ほん') =>
    wordEntry({
      id: '1',
      kanji: [{ text: '本' }],
      kana: [{ text: kana }],
      sense: [{ partOfSpeech: ['n'], gloss: [{ text: gloss }] }],
    })
  const used = [{ key: 'ja.word.hon', source: 'jmdict', ref: '1', written: '本', reading: 'ほん' }]
  const before = { '1': entry('book') }
  assert.deepEqual(changes(used, before, { '1': entry('book') }), [])
  assert.match(changes(used, before, { '1': entry('book, volume') })[0], /before: .*book\n.*now: .*volume/)
  assert.match(changes(used, before, {})[0], /no longer in jmdict/)
  assert.match(changes(used, {}, { '1': entry('book', 'もと') })[0], /reading ほん is not in the entry/)
  // First check of a new word: nothing to compare with yet.
  assert.deepEqual(changes(used, {}, { '1': entry('book') }), [])
})
