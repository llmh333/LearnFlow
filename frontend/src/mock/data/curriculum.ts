import type { ContentSource, Course } from '@/types/domain'

export const MOCK_CONTENT_SOURCES: ContentSource[] = [
  {
    key: 'jmdict',
    name: 'JMdict (Japanese Dictionary)',
    url: 'https://www.edrdg.org/jmdict/j_jmdict.html',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://www.edrdg.org/edrdg/licence.html',
    attribution: 'Electronic Dictionary Research and Development Group (EDRDG).',
  },
  {
    key: 'cc-cedict',
    name: 'CC-CEDICT (Chinese Dictionary)',
    url: 'https://www.mdbg.net/chinese/dictionary?page=cedict',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'MDBG & CC-CEDICT community Mandarin dictionary project.',
  },
  {
    key: 'wordnet',
    name: 'Princeton WordNet (English Lexicon)',
    url: 'https://wordnet.princeton.edu/',
    license: 'WordNet 3.0 License',
    licenseUrl: 'https://wordnet.princeton.edu/license-and-commercial-use',
    attribution: 'Princeton University Cognitive Science Laboratory lexical database.',
  },
  {
    key: 'tatoeba',
    name: 'Tatoeba Multilingual Corpus',
    url: 'https://tatoeba.org',
    license: 'CC BY 2.0 FR',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/fr/',
    attribution: 'Tatoeba collaborative community sentences for English, Chinese, and Japanese.',
  },
  {
    key: 'animcjk',
    name: 'AnimCJK',
    url: 'https://github.com/parsimonhi/animCJK',
    license: 'LGPL / Arphic Public License',
    attribution: 'Animated vector stroke orders for Kanji and Hanzi by François Mizessyn.',
  },
]

export const MOCK_COURSES: Course[] = [
  {
    id: 0,
    key: 'ja.course.kana',
    language: 'ja',
    level: null,
    title: 'Japanese Kana (Bảng chữ cái)',
    description: 'Làm quen bảng chữ cái Hiragana và Katakana cơ bản.',
    status: 'REVIEWED',
    units: [],
  },
  {
    id: 1,
    key: 'ja.course.n5',
    language: 'ja',
    level: 'N5',
    title: 'Japanese N5 Foundation',
    description: 'Master essential Japanese grammar, greetings, daily vocabulary, and basic Kanji.',
    status: 'REVIEWED',
    units: [
      {
        id: 101,
        key: 'ja-n5-u1',
        position: 1,
        title: 'Meeting & Greeting (出会いと挨拶)',
        description: 'First conversations, introducing yourself, and polite everyday expressions.',
        status: 'REVIEWED',
        lessons: [
          {
            id: 1001,
            key: 'ja-n5-u1-l1',
            position: 1,
            title: 'Self Introductions',
            status: 'REVIEWED',
            itemCount: 12,
          },
          {
            id: 1002,
            key: 'ja-n5-u1-l2',
            position: 2,
            title: 'Numbers & Time',
            status: 'REVIEWED',
            itemCount: 15,
          },
        ],
      },
    ],
  },
]
