import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert, Checkbox, Flex, Input, Segmented, Spin } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { Sentence } from '@/components/learning/LessonIntroCard'
import { useUnitTask } from '@/hooks/useLearning'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { coursePath } from '@/lib/learningPaths'
import { isWord } from '@/lib/skillExercises'
import type { SentenceItem, UnitTask } from '@/types/domain'

/** What a task is rated on, each 0–2; the information given must be right to pass (D115). */
const CRITERIA = [
  'Làm đủ các bước',
  'Nói đúng thông tin',
  'Dùng được mẫu câu của chương',
  'Người nghe hiểu được',
]
const INFORMATION = 1
const PASS_TOTAL = 6
const RATINGS = [
  { label: 'Chưa', value: 0 },
  { label: 'Một phần', value: 1 },
  { label: 'Được', value: 2 },
]

/** Four criteria the learner rates after comparing with the sample. */
function Rubric() {
  const [ratings, setRatings] = useState<(number | null)[]>(CRITERIA.map(() => null))
  const rated = ratings.every((r) => r !== null)
  const total = ratings.reduce<number>((sum, r) => sum + (r ?? 0), 0)
  const passed = total >= PASS_TOTAL && ratings[INFORMATION] !== 0
  const weak = CRITERIA.filter((_, i) => (ratings[i] ?? 0) < 2)
  return (
    <>
      <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">Tự chấm</h2>
      <p className="text-sm">Giọng Việt không bị trừ điểm, miễn là người nghe hiểu được.</p>
      {CRITERIA.map((name, i) => (
        <Flex key={name} align="center" justify="space-between" gap={8} wrap>
          <span className="font-semibold">{name}</span>
          <Segmented
            aria-label={name}
            options={RATINGS}
            // No rating yet selects nothing.
            value={ratings[i] ?? (-1 as number)}
            onChange={(value) => setRatings(ratings.map((r, j) => (j === i ? value : r)))}
          />
        </Flex>
      ))}
      <div role="status">
        {rated && (
          <Alert
            type={passed ? 'success' : 'warning'}
            showIcon
            message={`${passed ? 'Đạt' : 'Chưa đạt'}: ${total}/${CRITERIA.length * 2} điểm`}
            description={
              weak.length > 0
                ? `Làm lại một lần nữa, chú ý: ${weak.join(', ').toLowerCase()}.`
                : 'Vài ngày nữa bạn thử làm lại mà không xem câu mẫu nhé.'
            }
          />
        )}
      </div>
    </>
  )
}

/** Single words are simply right or wrong, one tick each. */
function WordChecks({ words }: { words: SentenceItem[] }) {
  const [right, setRight] = useState<string[]>([])
  return (
    <>
      <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">Tự chấm</h2>
      <Checkbox.Group value={right} onChange={setRight} aria-label="Từ bạn làm đúng">
        <Flex gap={12} wrap>
          {words.map((w) => (
            <Checkbox key={w.key} value={w.key}>
              {w.text}
            </Checkbox>
          ))}
        </Flex>
      </Checkbox.Group>
      <p role="status" className="font-bold">
        Đúng {right.length}/{words.length}.{' '}
        {right.length < words.length && 'Tập lại những từ chưa đánh dấu.'}
      </p>
    </>
  )
}

// shortcut: the answer and the rating stay on this page, save them when progress should count them.
function Task({ task }: { task: UnitTask }) {
  const study = useStudyLanguage()
  const [revealed, setRevealed] = useState(false)
  const words = [...task.listen, ...task.model]
  const onlyWords = words.every(isWord)
  return (
    <Flex vertical gap={16} className="text-base text-slate-700 dark:text-slate-200">
      <p>
        Dùng những gì đã học trong chương cho một tình huống mới. Nói to hoặc viết ra, đừng xem lại
        bài. Làm xong mới mở câu mẫu.
      </p>
      {task.listen.length > 0 && (
        <Flex gap={16} wrap aria-label="Phần nghe" role="group">
          {task.listen.map((s, i) => (
            <Flex key={s.key} align="center" gap={6}>
              <span className="font-semibold">Nghe {i + 1}</span>
              <PronounceButton word={s.text} languageCode={study.code} />
            </Flex>
          ))}
        </Flex>
      )}
      <ol className="flex list-decimal flex-col gap-2 pl-5">
        {task.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <Input.TextArea
        aria-label="Câu trả lời của bạn"
        placeholder="Viết câu trả lời ở đây, hoặc nói to rồi để trống"
        lang={study.code || undefined}
        autoSize={{ minRows: 3 }}
      />
      {revealed ? (
        <>
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">Câu mẫu</h2>
          {!onlyWords && (
            <p className="text-sm">Câu của bạn không cần giống hệt, chỉ cần đúng ý và đúng mẫu.</p>
          )}
          {words.map((s) => (
            <Sentence key={s.key} sentence={s} />
          ))}
          {onlyWords ? <WordChecks words={words} /> : <Rubric />}
          {!onlyWords && (
            <Link
              to={`/ai-tutor?scenario=UNIT&unit=${encodeURIComponent(task.unitKey)}`}
              className="font-semibold text-sky-700 dark:text-sky-300"
            >
              Nói chuyện với AI về chương này
            </Link>
          )}
        </>
      ) : (
        <Button type="button" variant="primary" onClick={() => setRevealed(true)}>
          Xem câu mẫu
        </Button>
      )}
    </Flex>
  )
}

/** The task closing a unit (D115): use the whole unit in a new situation, then rate oneself. */
export function UnitTaskPage() {
  const { courseKey = '', unitKey = '' } = useParams()
  const task = useUnitTask(courseKey, unitKey)
  const closed = task.error instanceof ApiError && task.error.status === 409
  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      <Link
        to={coursePath(courseKey)}
        className="flex items-center gap-2 text-sm font-semibold text-slate-500"
      >
        <ArrowLeftOutlined /> Về khoá học
      </Link>
      {task.isLoading ? (
        <Flex justify="center" className="py-16">
          <Spin />
        </Flex>
      ) : task.data ? (
        <>
          <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
            Nhiệm vụ: {task.data.title}
          </h1>
          <Task key={task.data.unitKey} task={task.data} />
        </>
      ) : (
        <Alert
          type={closed ? 'info' : 'error'}
          showIcon
          message={
            closed
              ? 'Bạn học xong các bài trong chương rồi quay lại nhé.'
              : 'Chưa tải được nhiệm vụ. Bạn thử lại nhé.'
          }
        />
      )}
    </Flex>
  )
}
