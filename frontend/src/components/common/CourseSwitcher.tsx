import { Flex, Popover, Radio } from 'antd'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { fetchToday } from '@/api/learning'
import {
  IconCheck,
  IconChevronDown,
  IconGraduationCap,
  IconSparkles,
  LanguageFlagBadge,
} from '@/assets'
import { Button } from '@/components/ui/Button'
import { useChangeStudyLanguage } from '@/hooks/useAccount'
import { useLanguages, useStudyLanguage } from '@/hooks/useLanguages'
import { useToday } from '@/hooks/useLearning'
import { COURSES, COURSES_BY_CODE, courseLevelLabel, type CourseDefinition } from '@/lib/courses'
import { cn } from '@/lib/cn'
import { isCoursePage, pageAfterSwitch } from '@/lib/languageSwitch'

interface CourseSwitcherProps {
  className?: string
  /** Called when the learner leaves the switcher for a page, e.g. to close the menu it is in. */
  onNavigate?: () => void
}

export function CourseSwitcher({ className, onNavigate }: CourseSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const languages = useLanguages()
  const study = useStudyLanguage()
  const changeLanguage = useChangeStudyLanguage(async () => {
    // The server already answers for the new language here.
    const courseKey = isCoursePage(pathname)
      ? await fetchToday().then(
          (plan) => plan.courseKey,
          () => null,
        )
      : null
    // Replaces the entry, so Back does not reopen a page of the previous language. At once, because
    // the router would otherwise draw the old page one more time, already in the new language.
    await navigate(pageAfterSwitch(pathname, courseKey), { replace: true, flushSync: true })
  })
  const today = useToday()

  // Only languages the backend has enabled can be studied (D3); the others show as coming soon.
  // The choice lives on the server profile (D70), so every page and device follows it.
  const enabledCodes = new Set((languages.data ?? []).map((language) => language.code))
  const selectedLanguageCode = study.code
  const activeCourse = COURSES_BY_CODE[selectedLanguageCode] ?? COURSES[0]
  const currentLevel = courseLevelLabel(today.data?.courseKey, selectedLanguageCode)
  const currentCourseTitle = today.data?.courseTitle ?? null

  // antd Popover closes on outside click but not on Escape.
  useEffect(() => {
    if (!isOpen) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  function close() {
    setIsOpen(false)
    onNavigate?.()
  }

  function handleOpenOnboarding() {
    close()
    navigate('/onboarding')
  }

  function handleOpenPath() {
    close()
    navigate('/courses')
  }

  const content = (
    <div className="w-80 sm:w-96">
      {/* Popover Header */}
      <Flex
        align="center"
        justify="space-between"
        className="border-b border-slate-100 pb-3 mb-3 dark:border-[#25343B]"
      >
        <Flex align="center" gap={8}>
          <Flex
            component="span"
            align="center"
            justify="center"
            className="h-7 w-7 rounded-xl bg-[#58CC02]/15 text-[#58CC02]"
          >
            <IconSparkles size={16} />
          </Flex>
          <div>
            <h4 className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">
              Đổi ngôn ngữ
            </h4>
            <p className="text-[11px] text-slate-400">Tiến độ của từng ngôn ngữ được giữ riêng</p>
          </div>
        </Flex>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          3 ngôn ngữ
        </span>
      </Flex>

      {/* Courses: a radio group, so arrow keys move between them */}
      <Radio.Group
        value={selectedLanguageCode}
        onChange={(event) => {
          const code = event.target.value as string
          if (code !== selectedLanguageCode) {
            changeLanguage.mutate(code, { onSuccess: close })
          }
        }}
        disabled={changeLanguage.isPending}
        aria-label="Khoá học"
        className="w-full"
      >
        <Flex vertical gap={10}>
          {COURSES.map((course) => (
            <CourseOption
              key={course.code}
              course={course}
              isCurrent={course.code === selectedLanguageCode}
              available={enabledCodes.has(course.code)}
              level={course.code === selectedLanguageCode ? currentLevel : course.defaultLevel}
              currentCourseTitle={currentCourseTitle}
              onOpenPath={handleOpenPath}
            />
          ))}
        </Flex>
      </Radio.Group>

      {/* Footer CTA: Retake Onboarding / Level Placement */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#25343B]">
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={handleOpenOnboarding}
          className="w-full py-2.5 font-black"
        >
          <IconGraduationCap size={16} />
          <span>Chọn lại điểm bắt đầu</span>
        </Button>
      </div>
    </div>
  )

  return (
    <Popover
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger="click"
      placement="bottomRight"
      arrow={false}
      content={content}
      classNames={{
        container:
          'rounded-3xl border-2 border-b-4 border-slate-200 bg-white p-4 shadow-2xl dark:border-[#2B3940] dark:bg-[#1A262C]',
      }}
    >
      {/* Tactile 3D Pill Button replacing crude native select */}
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`Khoá đang học: ${activeCourse.name}, cấp ${currentLevel}. Bấm để đổi.`}
        className={cn(
          'group inline-flex items-center gap-2 rounded-2xl border-2 px-3 py-1.5 text-xs font-black transition-all select-none cursor-pointer',
          'border-b-4 active:border-b-2 active:translate-y-[2px]',
          isOpen
            ? 'border-[#1CB0F6] bg-sky-50 text-sky-900 shadow-sm dark:border-[#1899D6] dark:bg-sky-950/40 dark:text-sky-200'
            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-[#2B3940] dark:bg-[#1B272C] dark:text-slate-200 dark:hover:bg-[#202F36]',
          className,
        )}
      >
        <LanguageFlagBadge code={selectedLanguageCode} size={20} />
        <span className="font-extrabold text-slate-800 dark:text-slate-100">
          {activeCourse.name}
        </span>
        <span className="whitespace-nowrap rounded-full bg-[#E5F6FD] px-2 py-0.5 text-[11px] font-black text-[#0284C7] dark:bg-sky-950/80 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
          {currentLevel}
        </span>
        <IconChevronDown
          size={14}
          className={cn(
            'text-slate-400 transition-transform duration-200',
            isOpen && 'rotate-180 text-[#1CB0F6]',
          )}
        />
      </button>
    </Popover>
  )
}

interface CourseOptionProps {
  course: CourseDefinition
  isCurrent: boolean
  available: boolean
  level: string
  currentCourseTitle: string | null
  onOpenPath: () => void
}

function CourseOption({
  course,
  isCurrent,
  available,
  level,
  currentCourseTitle,
  onOpenPath,
}: CourseOptionProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border-2 p-3 transition-all',
        isCurrent
          ? 'border-[#1CB0F6] bg-sky-50/60 dark:border-[#1899D6] dark:bg-sky-950/30'
          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-[#2B3940] dark:bg-[#162025]',
        !available && 'opacity-60 hover:border-slate-200',
      )}
    >
      {/* The radio dot is hidden; the whole row is the clickable label. */}
      <Radio
        value={course.code}
        disabled={!available}
        className="m-0 flex w-full cursor-pointer [&_.ant-radio]:sr-only [&>span:last-child]:w-full [&>span:last-child]:p-0"
      >
        <Flex align="center" justify="space-between" gap={8} component="span" className="w-full">
          <Flex align="center" gap={10} component="span" className="min-w-0 flex-1">
            <LanguageFlagBadge code={course.code} size={24} />
            <span className="block min-w-0">
              {/* On narrow screens the native name drops below the name instead of squeezing it. */}
              <Flex align="center" wrap gap="2px 8px" component="span">
                <span className="text-sm font-black text-slate-800 dark:text-white">
                  {course.name}
                </span>
                <span className="whitespace-nowrap rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  {course.nativeName}
                </span>
              </Flex>
              <span className="block text-[11px] text-slate-400 font-medium">{course.tagline}</span>
            </span>
          </Flex>

          <Flex align="center" gap={8} component="span" className="shrink-0 whitespace-nowrap">
            {available ? (
              <span className="rounded-full bg-white dark:bg-[#1B272C] px-2.5 py-1 text-xs font-black text-[#0284C7] border border-sky-200 dark:border-sky-800 shadow-2xs">
                {level}
              </span>
            ) : (
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">
                Sắp có
              </span>
            )}
            {isCurrent && (
              <Flex
                component="span"
                align="center"
                justify="center"
                className="h-6 w-6 rounded-full bg-[#58CC02] text-white"
              >
                <IconCheck size={14} />
              </Flex>
            )}
          </Flex>
        </Flex>
      </Radio>

      {/* The current course of the selected language, and a way into its path */}
      {isCurrent && (
        <div className="mt-3 pt-2.5 border-t border-sky-100 dark:border-sky-900/50">
          <Flex align="center" justify="space-between" gap={8}>
            <div className="min-w-0">
              <span className="block text-[10px] font-black uppercase text-sky-800 dark:text-sky-300 tracking-wider">
                Khoá đang học
              </span>
              <span className="block truncate text-xs font-bold text-slate-700 dark:text-slate-200">
                {currentCourseTitle ?? 'Chọn khoá trong lộ trình'}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenPath}
              className="shrink-0 rounded-xl border border-sky-200 bg-white px-2.5 py-1 text-xs font-black text-[#0284C7] hover:bg-sky-50 dark:border-sky-800 dark:bg-[#1A262C] dark:text-sky-300 cursor-pointer"
            >
              Mở lộ trình
            </button>
          </Flex>
        </div>
      )}
    </div>
  )
}
