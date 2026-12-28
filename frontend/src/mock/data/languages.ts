import type { Language } from '@/types/domain'

/** Mirrors backend /api/v1/languages, without zh: mock mode has no Chinese lessons. */
export const MOCK_LANGUAGES: Language[] = [
  { id: 1, code: 'ja', name: 'Japanese (Tiếng Nhật / 日本語)', speechLocale: 'ja-JP' },
  { id: 2, code: 'en', name: 'English (Tiếng Anh)', speechLocale: 'en-US' },
]
