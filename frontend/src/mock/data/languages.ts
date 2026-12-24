import type { Language } from '@/types/domain'

/** Mirrors backend /api/v1/languages, which only returns enabled languages (ja and en; zh is draft). */
export const MOCK_LANGUAGES: Language[] = [
  { id: 1, code: 'ja', name: 'Japanese (Tiếng Nhật / 日本語)', speechLocale: 'ja-JP' },
  { id: 2, code: 'en', name: 'English (Tiếng Anh)', speechLocale: 'en-US' },
]
