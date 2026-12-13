import type { Course } from '@/types/domain'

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
