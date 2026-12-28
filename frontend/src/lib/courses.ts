import type { LearningGoal } from '@/types/domain'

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
    name: 'English (Tiếng Anh)',
    nativeName: 'English',
    flag: '🇬🇧',
    tagline: 'Toàn cầu • Công việc • Du học',
    description: 'Phát triển phản xạ tự nhiên, ngữ pháp chuẩn xác và từ vựng phong phú.',
    defaultLevel: 'A1',
  },
  {
    code: 'zh',
    name: 'Chinese (Tiếng Trung)',
    nativeName: '中文 (普通话)',
    flag: '🇨🇳',
    tagline: 'Pinyin • Hán tự • HSK Chuẩn',
    description: 'Nắm vững 4 thanh điệu, quy tắc viết Hán tự và phản xạ giao tiếp đời sống.',
    defaultLevel: 'HSK 1',
  },
  {
    code: 'ja',
    name: 'Japanese (Tiếng Nhật)',
    nativeName: '日本語',
    flag: '🇯🇵',
    tagline: 'Kana • Kanji • JLPT',
    description: 'Học chắc Hiragana, Katakana, Hán tự Kanji và phản xạ ngữ pháp chuẩn Nhật.',
    defaultLevel: 'N5',
  },
]

export const COURSES_BY_CODE: Record<string, CourseDefinition> = COURSES.reduce(
  (acc, c) => ({ ...acc, [c.code]: c }),
  {},
)

export interface GoalOption {
  goal: LearningGoal
  title: string
  subtitle: string
  iconEmoji: string
  description: string
}

export const GOAL_OPTIONS: GoalOption[] = [
  {
    goal: 'CONVERSATION',
    title: 'Giao tiếp hàng ngày',
    subtitle: 'Nói tự tin • Tự nhiên • Không sợ sai',
    iconEmoji: '💬',
    description: 'Rèn luyện phản xạ hội thoại, phát âm chuẩn và các mẫu câu thông dụng nhất.',
  },
  {
    goal: 'TRAVEL',
    title: 'Du lịch & Trải nghiệm',
    subtitle: 'Khám phá văn hóa • Đi lại tự tin',
    iconEmoji: '✈️',
    description: 'Hỏi đường, gọi món ăn, đi tàu xe, check-in khách sạn và mua sắm dễ dàng.',
  },
  {
    goal: 'JLPT',
    title: 'Thi chứng chỉ & Sự nghiệp',
    subtitle: 'IELTS / HSK / JLPT • Đi làm & Du học',
    iconEmoji: '🎓',
    description:
      'Chinh phục các cấp bậc chứng chỉ quốc tế và mở rộng cơ hội phát triển nghề nghiệp.',
  },
]

export interface DailyTargetOption {
  minutes: number
  label: string
  tagline: string
  recommended?: boolean
}

export const DAILY_TARGET_OPTIONS: DailyTargetOption[] = [
  { minutes: 5, label: '5 phút / ngày', tagline: 'Nhẹ nhàng • Dễ duy trì' },
  { minutes: 10, label: '10 phút / ngày', tagline: 'Đều đặn • Rất hiệu quả', recommended: true },
  { minutes: 15, label: '15 phút / ngày', tagline: 'Tăng tốc • Tiến bộ nhanh' },
  { minutes: 20, label: '20 phút / ngày', tagline: 'Bứt phá • Chuyên sâu' },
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
