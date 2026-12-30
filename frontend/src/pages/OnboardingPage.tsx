import { Alert, Flex } from 'antd'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Flowy,
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconFlame,
  IconGraduationCap,
  IconSparkles,
  LanguageFlagBadge,
} from '@/assets'
import { Button } from '@/components/ui/Button'
import { useProfile, useUpdateProfile } from '@/hooks/useAccount'
import { useLanguages } from '@/hooks/useLanguages'
import { useCourseProgress } from '@/hooks/useLearning'
import { COURSES, COURSES_BY_CODE, DAILY_TARGET_OPTIONS } from '@/lib/courses'
import { cn } from '@/lib/cn'
import { languageTraits } from '@/lib/languages'
import { useUiStore } from '@/stores/uiStore'

type OnboardingStep = 1 | 2 | 3

const LAST_STEP = 3

type Start = 'NEW' | 'KNOWS_KANA' | 'KNOWS_N5'

/** Where a learner starts (D32): the Kana course, or the kana placement test to skip it. */
const START_OPTIONS: {
  value: Start
  code: string
  name: string
  description: string
  pillColor: string
}[] = [
  {
    value: 'NEW',
    code: 'Kana',
    name: 'Mới bắt đầu',
    description: 'Học từ đầu: hai bảng chữ Hiragana và Katakana, rồi tới N5.',
    pillColor:
      'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700',
  },
  {
    value: 'KNOWS_KANA',
    code: 'N5',
    name: 'Đã đọc được Kana',
    description:
      'Làm bài kiểm tra đọc, nghe và viết chữ; đạt thì bỏ qua khoá Kana và vào thẳng N5.',
    pillColor:
      'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-700',
  },
]

/**
 * Languages without kana start at unit 1 of their first course. The English placement test (D77)
 * is added with the A1 units it tests out of.
 */
/**
 * "Already studied N5" (D32): a 15-question check skips the whole N5 course. Shown only once N5
 * has all its units (0–10) in the catalog, so a test never skips content that is not there.
 */
const N5_UNITS = 11
const KNOWS_N5_OPTION: (typeof START_OPTIONS)[number] = {
  value: 'KNOWS_N5',
  code: 'N4',
  name: 'Đã học N5',
  description:
    'Làm bài kiểm tra 20 câu về từ, chữ Hán, ngữ pháp, nghe và đọc; đạt thì bỏ qua khoá N5 và học tiếp N4.',
  pillColor:
    'bg-violet-100 text-violet-800 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-700',
}

const SPACED_START_OPTIONS: typeof START_OPTIONS = [
  {
    value: 'NEW',
    code: 'A1',
    name: 'Mới bắt đầu',
    description: 'Học từ unit 1 của khoá A1: chào hỏi, giới thiệu bản thân, gia đình.',
    pillColor: START_OPTIONS[0].pillColor,
  },
]

/** Chinese has no kana: it starts at HSK 1 unit 0 (Pinyin and tones). */
const ZH_START_OPTIONS: typeof START_OPTIONS = [
  {
    ...SPACED_START_OPTIONS[0],
    code: 'HSK 1',
    description:
      'Học từ unit 0 của khoá HSK 1 (theo HSK 2.0): Pinyin, thanh điệu, rồi chào hỏi và gia đình.',
  },
]

export function OnboardingPage() {
  const navigate = useNavigate()
  const { data: profile } = useProfile()
  const updateProfileMutation = useUpdateProfile()

  const languages = useLanguages()
  const setOnboarded = useUiStore((state) => state.setOnboarded)

  // Only languages the backend has enabled have a course (D3); the others are shown as coming soon.
  const enabledCodes = new Set((languages.data ?? []).map((language) => language.code))
  const isAvailable = (code: string) => enabledCodes.has(code)

  // Step state
  const [step, setStep] = useState<OnboardingStep>(1)
  const [selectedLanguage, setSelectedLanguage] = useState<string>(
    () => profile?.studyLanguage ?? '',
  )
  // The profile may load after the first render; default to its language once it has.
  const language = selectedLanguage || profile?.studyLanguage || languages.data?.[0]?.code || ''
  const [start, setStart] = useState<Start>('NEW')
  const [selectedDailyMinutes, setSelectedDailyMinutes] = useState<number>(
    () => profile?.dailyMinutes || 10,
  )

  const activeCourse = COURSES_BY_CODE[language] ?? COURSES[0]

  const n5 = useCourseProgress('ja.course.n5')
  const n5Complete = (n5.data?.units.length ?? 0) >= N5_UNITS
  const startOptions =
    language === 'ja' && n5Complete
      ? [...START_OPTIONS, KNOWS_N5_OPTION]
      : language === 'zh'
        ? ZH_START_OPTIONS
        : languageTraits(language).usesKana
          ? START_OPTIONS
          : SPACED_START_OPTIONS
  const startOption = startOptions.find((option) => option.value === start) ?? startOptions[0]

  function handleSelectLanguage(code: string) {
    if (isAvailable(code)) setSelectedLanguage(code)
  }

  function handleNextStep() {
    if (step < LAST_STEP) {
      setStep((prev) => (prev + 1) as OnboardingStep)
    }
  }

  function handlePrevStep() {
    if (step > 1) {
      setStep((prev) => (prev - 1) as OnboardingStep)
    }
  }

  function handleFinish() {
    // The study language is saved on the server with the rest (D70, D77).
    updateProfileMutation.mutate(
      { dailyMinutes: selectedDailyMinutes, studyLanguage: language },
      {
        onSuccess: () => {
          setOnboarded(true)
          navigate(
            startOption.value === 'KNOWS_KANA'
              ? '/placement'
              : startOption.value === 'KNOWS_N5'
                ? '/placement?course=ja.course.n5'
                : '/today',
            { replace: true },
          )
        },
      },
    )
  }

  const stepProgress = (step / LAST_STEP) * 100

  return (
    <Flex
      vertical
      justify="space-between"
      className="min-h-screen bg-[#F7F9FA] text-[#374151] dark:bg-[#131F24] dark:text-[#E5E7EB] selection:bg-[#58CC02] selection:text-white"
    >
      {/* Top Header & Wizard Progress */}
      <header className="sticky top-0 z-20 border-b-2 border-slate-200 bg-white/95 px-4 sm:px-8 py-3.5 backdrop-blur-md dark:border-[#2B3940] dark:bg-[#1A262C]/95">
        <Flex align="center" justify="space-between" gap={16} className="mx-auto max-w-4xl">
          <Flex align="center" gap={12}>
            {step > 1 && (
              <button
                type="button"
                onClick={handlePrevStep}
                aria-label="Bước trước"
                className="flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer transition-all"
              >
                <IconArrowLeft size={18} />
              </button>
            )}
            <Flex align="center" gap={8} className="font-black text-slate-800 dark:text-white">
              <Flowy size={26} />
              <span className="hidden text-base tracking-tight sm:inline">LearnFlow</span>
            </Flex>
          </Flex>

          {/* Step Progress Bar */}
          <div className="flex-1 max-w-xs sm:max-w-md sm:mx-4">
            <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden border border-slate-200 dark:border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-[#58CC02] to-[#1CB0F6] rounded-full transition-all duration-300 ease-out"
                style={{ width: `${stepProgress}%` }}
              />
            </div>
            <span className="mt-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
              Bước {step} / {LAST_STEP}
            </span>
          </div>

          {/* Quick Skip button */}
          <button
            type="button"
            onClick={handleFinish}
            className="whitespace-nowrap text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 underline cursor-pointer"
          >
            Bỏ qua
          </button>
        </Flex>
      </header>

      {/* Main Wizard Content Area */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center p-4 sm:p-6 lg:p-8">
        {/* Step 1: Select Language Course */}
        {step === 1 && (
          <div className="w-full space-y-6 animate-fade-in">
            <Flex align="flex-start" gap={16}>
              <Flex
                align="center"
                justify="center"
                className="shrink-0 h-14 w-14 rounded-2xl bg-white dark:bg-[#1A262C] border-2 border-b-4 border-slate-200 dark:border-[#2B3940] shadow-xs"
              >
                <Flowy size={40} className="animate-bounce-playful" />
              </Flex>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F6FD] px-3 py-0.5 text-xs font-black text-[#0284C7] dark:bg-sky-950/60 dark:text-sky-300 mb-1">
                  <IconSparkles size={13} />
                  <span>Bước 1: Chọn ngôn ngữ</span>
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                  Bạn muốn học tiếng gì?
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Bạn đổi được bất cứ lúc nào, tiến độ của từng ngôn ngữ được giữ riêng.
                </p>
              </div>
            </Flex>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              {COURSES.map((course) => {
                const isSelected = language === course.code
                const available = isAvailable(course.code)
                return (
                  <button
                    key={course.code}
                    type="button"
                    disabled={!available}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectLanguage(course.code)}
                    className={cn(
                      'group relative flex flex-col justify-between rounded-3xl p-5 text-left transition-all border-2 border-b-4',
                      available
                        ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0 active:border-b-2'
                        : 'cursor-not-allowed opacity-60',
                      isSelected
                        ? 'border-[#58CC02] bg-[#F3FCE8] shadow-md dark:border-[#46A302] dark:bg-emerald-950/30'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-[#2B3940] dark:bg-[#1A262C] dark:hover:bg-[#202F36]',
                    )}
                  >
                    <div>
                      <Flex align="center" justify="space-between" className="mb-4">
                        <LanguageFlagBadge code={course.code} size={36} />
                        {isSelected ? (
                          <Flex
                            align="center"
                            justify="center"
                            className="h-7 w-7 rounded-full bg-[#58CC02] text-white shadow-xs"
                          >
                            <IconCheck size={16} />
                          </Flex>
                        ) : (
                          <div className="h-7 w-7 rounded-full border-2 border-slate-200 dark:border-slate-700" />
                        )}
                      </Flex>

                      <h3 className="text-lg font-black text-slate-800 dark:text-white">
                        {course.name}
                      </h3>
                      <p className="text-xs font-bold text-[#58CC02] mt-0.5">{course.nativeName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                        {course.description}
                      </p>
                    </div>

                    <Flex
                      align="center"
                      justify="space-between"
                      className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-800 text-[11px] font-black text-slate-400"
                    >
                      <span>{course.tagline}</span>
                      {!available && (
                        <span className="rounded-full bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 text-amber-800 dark:text-amber-300">
                          Sắp ra mắt
                        </span>
                      )}
                    </Flex>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Step 2: Select Starting Proficiency Level */}
        {step === 2 && (
          <div className="w-full space-y-6 animate-fade-in">
            <Flex align="flex-start" gap={16}>
              <Flex
                align="center"
                justify="center"
                className="shrink-0 h-14 w-14 rounded-2xl bg-white dark:bg-[#1A262C] border-2 border-b-4 border-slate-200 dark:border-[#2B3940] shadow-xs"
              >
                <Flowy size={40} className="animate-bounce-playful" />
              </Flex>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-black text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 mb-1">
                  <IconGraduationCap size={13} />
                  <span>Bước 2: Điểm bắt đầu</span>
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Bạn đã biết {activeCourse.name.replace('Tiếng', 'tiếng')} đến đâu?</span>
                  <LanguageFlagBadge code={activeCourse.code} size={28} />
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Chọn điểm bắt đầu để LearnFlow xếp đúng bài học đầu tiên cho bạn.
                </p>
              </div>
            </Flex>

            <div className="space-y-3 pt-2">
              {startOptions.map((level) => {
                const isSelected = startOption.value === level.value
                return (
                  <button
                    key={level.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setStart(level.value)}
                    className={cn(
                      'w-full flex items-center justify-between rounded-3xl p-4 sm:p-5 text-left transition-all border-2 border-b-4 cursor-pointer',
                      'hover:-translate-y-0.5 active:translate-y-0 active:border-b-2',
                      isSelected
                        ? 'border-[#1CB0F6] bg-sky-50 shadow-md dark:border-[#1899D6] dark:bg-sky-950/30'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-[#2B3940] dark:bg-[#1A262C] dark:hover:bg-[#202F36]',
                    )}
                  >
                    <Flex align="center" gap={14}>
                      <Flex
                        align="center"
                        justify="center"
                        className={cn(
                          'h-12 w-16 sm:w-20 shrink-0 rounded-2xl font-black text-sm border shadow-2xs',
                          level.pillColor,
                        )}
                      >
                        {level.code}
                      </Flex>

                      <div>
                        <h4 className="text-base font-black text-slate-800 dark:text-white">
                          {level.name}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {level.description}
                        </p>
                      </div>
                    </Flex>

                    <div className="shrink-0 ml-3">
                      {isSelected ? (
                        <Flex
                          align="center"
                          justify="center"
                          className="h-7 w-7 rounded-full bg-[#1CB0F6] text-white shadow-xs"
                        >
                          <IconCheck size={16} />
                        </Flex>
                      ) : (
                        <div className="h-7 w-7 rounded-full border-2 border-slate-200 dark:border-slate-700" />
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Step 3: Select Daily Time Commitment */}
        {step === 3 && (
          <div className="w-full space-y-6 animate-fade-in">
            <Flex align="flex-start" gap={16}>
              <Flex
                align="center"
                justify="center"
                className="shrink-0 h-14 w-14 rounded-2xl bg-[#FF9600]/15 text-[#FF9600]"
              >
                <IconFlame size={36} className="animate-bounce-playful" />
              </Flex>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-0.5 text-xs font-black text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 mb-1">
                  <IconClock size={13} />
                  <span>Bước 3: Thời gian mỗi ngày</span>
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                  Bạn muốn dành bao nhiêu phút mỗi ngày?
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Đều đặn mỗi ngày quan trọng hơn học dồn một lần. Bạn có thể thay đổi bất kỳ lúc
                  nào.
                </p>
              </div>
            </Flex>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {DAILY_TARGET_OPTIONS.map((opt) => {
                const isSelected = selectedDailyMinutes === opt.minutes
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedDailyMinutes(opt.minutes)}
                    className={cn(
                      'group relative flex flex-col justify-between rounded-3xl p-5 text-left transition-all border-2 border-b-4 cursor-pointer',
                      'hover:-translate-y-0.5 active:translate-y-0 active:border-b-2',
                      isSelected
                        ? 'border-[#58CC02] bg-[#F3FCE8] shadow-md dark:border-[#46A302] dark:bg-emerald-950/30'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-[#2B3940] dark:bg-[#1A262C] dark:hover:bg-[#202F36]',
                    )}
                  >
                    <div>
                      <Flex align="center" justify="space-between" className="mb-3">
                        <span className="text-2xl font-black text-slate-800 dark:text-white">
                          {opt.label}
                        </span>
                        {isSelected ? (
                          <Flex
                            align="center"
                            justify="center"
                            className="h-7 w-7 rounded-full bg-[#58CC02] text-white shadow-xs"
                          >
                            <IconCheck size={16} />
                          </Flex>
                        ) : (
                          <div className="h-7 w-7 rounded-full border-2 border-slate-200 dark:border-slate-700" />
                        )}
                      </Flex>
                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {opt.tagline}
                      </p>
                    </div>

                    {opt.recommended && (
                      <div className="mt-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FF9600] px-2.5 py-0.5 text-[10px] font-black uppercase text-white shadow-2xs">
                          Nên chọn
                        </span>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {updateProfileMutation.isError && (
          <Alert
            type="error"
            showIcon
            className="mt-6 w-full"
            message="Không lưu được lựa chọn của bạn. Vui lòng thử lại."
          />
        )}
      </main>

      {/* Bottom Sticky Action Footer */}
      <footer className="sticky bottom-0 z-20 border-t-2 border-slate-200 bg-white/95 px-4 sm:px-8 py-4 backdrop-blur-md dark:border-[#2B3940] dark:bg-[#1A262C]/95">
        <Flex align="center" justify="space-between" gap={16} className="mx-auto max-w-3xl">
          {step > 1 ? (
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={handlePrevStep}
              className="gap-2"
            >
              <IconArrowLeft size={18} />
              <span>Quay lại</span>
            </Button>
          ) : (
            <div />
          )}

          {step < LAST_STEP ? (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleNextStep}
              className="gap-2 px-8 min-w-[160px]"
            >
              <span>Tiếp tục</span>
              <IconArrowRight size={18} />
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleFinish}
              disabled={updateProfileMutation.isPending}
              className="gap-2 px-8 bg-[#58CC02] hover:bg-[#52be02] border-[#46A302] shadow-md"
            >
              <span>{updateProfileMutation.isPending ? 'Đang lưu…' : 'Bắt đầu học'}</span>
            </Button>
          )}
        </Flex>
      </footer>
    </Flex>
  )
}
