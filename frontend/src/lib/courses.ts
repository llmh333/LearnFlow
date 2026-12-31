export interface CourseDefinition {
  code: string
  name: string
  nativeName: string
  flag: string
  tagline: string
  description: string
  defaultLevel: string
}

export const COURSES: CourseDefinition[] = [
  {
    code: 'en',
    name: 'Tiếng Anh',
    nativeName: 'English',
    flag: '🇬🇧',
    tagline: 'A1 • A2',
    description:
      'Từ chào hỏi tới hội thoại hằng ngày, có phiên âm và ngữ pháp giải thích bằng tiếng Việt.',
    defaultLevel: 'A1',
  },
  {
    code: 'zh',
    name: 'Tiếng Trung',
    nativeName: '中文 (普通话)',
    flag: '🇨🇳',
    tagline: 'Pinyin • Chữ Hán • HSK 1 (300 từ)',
    description: 'Bắt đầu từ Pinyin và thanh điệu, rồi tới chào hỏi và gia đình.',
    defaultLevel: 'HSK 1',
  },
  {
    code: 'ja',
    name: 'Tiếng Nhật',
    nativeName: '日本語',
    flag: '🇯🇵',
    tagline: 'Kana • N5 • N4',
    description: 'Học Hiragana và Katakana trước, rồi tới từ, ngữ pháp và hội thoại N5, N4.',
    defaultLevel: 'N5',
  },
]

export const COURSES_BY_CODE: Record<string, CourseDefinition> = COURSES.reduce(
  (acc, c) => ({ ...acc, [c.code]: c }),
  {},
)

export interface DailyTargetOption {
  minutes: number
  label: string
  tagline: string
  recommended?: boolean
}

export const DAILY_TARGET_OPTIONS: DailyTargetOption[] = [
  { minutes: 5, label: '5 phút / ngày', tagline: 'Nhẹ nhàng, dễ giữ thói quen' },
  {
    minutes: 10,
    label: '10 phút / ngày',
    tagline: 'Vừa đủ cho một bài mới và phần ôn',
    recommended: true,
  },
  { minutes: 15, label: '15 phút / ngày', tagline: 'Thêm thời gian luyện nghe và nói' },
  { minutes: 20, label: '20 phút / ngày', tagline: 'Dành cho ngày rảnh' },
]

/**
 * Short level label for a course key, shown in the header pill: `ja.course.kana` → `Kana`,
 * `ja.course.n5` → `N5`. Falls back to the language's default level when there is no course yet.
 */
export function courseLevelLabel(courseKey: string | null | undefined, languageCode: string) {
  const slug = courseKey?.split('.').pop()
  if (!slug) return COURSES_BY_CODE[languageCode]?.defaultLevel ?? ''
  return slug === 'kana' ? 'Kana' : slug.toUpperCase()
}
