import { useState } from 'react'
import { Checkbox, Flex, Progress } from 'antd'
import { CheckOutlined, CloseOutlined } from '@ant-design/icons'
import { cn } from '@/lib/cn'
import { clock, firstQuestion, LANGUAGE_SCORE, LISTENING_SCORE } from '@/lib/exam'
import type { ExamAttempt, ExamGroup, ExamPaper, ExamQuestion } from '@/types/domain'
import { ExamText } from './ExamText'

/** Below this share of right answers a question type is worth practising. */
const WEAK = 0.6
const WHO = { narrator: 'Dẫn', man: 'Nam', woman: 'Nữ' }

function PartScore({
  label,
  score,
  part,
}: {
  label: string
  score: number
  part: { max: number; min: number }
}) {
  return (
    <div>
      <Flex justify="space-between" className="font-bold text-slate-700 dark:text-slate-200">
        <span>{label}</span>
        <span>
          {score}/{part.max}
        </span>
      </Flex>
      <Progress
        percent={(score / part.max) * 100}
        showInfo={false}
        strokeColor={score >= part.min ? '#58cc02' : '#ff9600'}
        aria-label={`Điểm ${label}`}
      />
      <span className="text-sm text-slate-600 dark:text-slate-300">
        Cần ít nhất {part.min} điểm phần này
      </span>
    </div>
  )
}

function ReviewedQuestion({
  number,
  question,
  answer,
}: {
  number: number
  question: ExamQuestion
  answer: number
}) {
  return (
    <li className="flex flex-col gap-2 border-t-2 border-slate-200 pt-4 dark:border-slate-700">
      <p className="text-lg leading-loose text-slate-800 dark:text-slate-100">
        <b className="mr-2">Câu {number}</b>
        {question.text && <ExamText text={question.text} />}
      </p>
      {question.script.length > 0 && (
        <ul className="text-base leading-loose text-slate-700 dark:text-slate-200">
          {question.script.map((line, i) => (
            <li key={i}>
              <span className="mr-2 text-sm text-slate-500 dark:text-slate-400">
                {WHO[line.who]}:
              </span>
              <ExamText text={line.text} />
            </li>
          ))}
        </ul>
      )}
      <ul className="flex flex-col gap-1">
        {question.options.map((option, i) => {
          const right = i + 1 === question.answer
          const chosen = i + 1 === answer
          return (
            <li
              key={i}
              className={cn(
                'text-lg',
                right
                  ? 'font-bold text-lime-700 dark:text-lime-400'
                  : chosen
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-600 dark:text-slate-300',
              )}
            >
              <span className="mr-2 inline-block w-4">
                {right ? (
                  <CheckOutlined aria-label="Đáp án đúng" />
                ) : chosen ? (
                  <CloseOutlined aria-label="Bạn chọn" />
                ) : null}
              </span>
              <ExamText text={option} />
            </li>
          )
        })}
      </ul>
      {answer === 0 && (
        <p className="text-sm text-slate-600 dark:text-slate-300">Bạn chưa trả lời câu này.</p>
      )}
      <p className="text-slate-700 dark:text-slate-200">{question.why}</p>
    </li>
  )
}

/** The report of a finished exam: estimated scores, question types to practise, every question. */
export function ExamResult({ paper, attempt }: { paper: ExamPaper; attempt: ExamAttempt }) {
  const [onlyWrong, setOnlyWrong] = useState(true)
  const { languageScore, listeningScore, passed } = attempt
  const groups = paper.sections.flatMap((section, s) =>
    section.listening && listeningScore === null
      ? []
      : section.groups.map((group: ExamGroup, g) => {
          const first = firstQuestion(paper, s, g)
          const isRight = (i: number) => attempt.answers[first + i] === group.questions[i].answer
          const right = group.questions.filter((_, i) => isRight(i)).length
          return { group, first, isRight, right, share: right / group.questions.length }
        }),
  )
  const weak = groups.filter((g) => g.share < WEAK).sort((a, b) => a.share - b.share)
  return (
    <Flex vertical gap={24}>
      <Flex vertical gap={12} role="status">
        <p className="text-3xl font-extrabold text-slate-800 dark:text-slate-100">
          {listeningScore === null
            ? `${languageScore}/120 điểm`
            : `${languageScore + listeningScore}/180 điểm`}
        </p>
        <p className="font-bold text-slate-700 dark:text-slate-200">
          {passed === null
            ? 'Bạn chưa thi phần nghe nên chưa biết có đủ điểm đạt không.'
            : passed
              ? 'Bạn đủ điểm đạt theo mức của JLPT.'
              : `Bạn chưa đủ điểm đạt. Cần từ ${paper.pass} điểm và đủ điểm từng phần.`}
        </p>
        <PartScore label="Ngôn ngữ và đọc" score={languageScore} part={LANGUAGE_SCORE} />
        {listeningScore !== null && (
          <PartScore label="Nghe" score={listeningScore} part={LISTENING_SCORE} />
        )}
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Đây là điểm ước lượng theo số câu đúng. Điểm thật của JLPT còn tính theo độ khó của câu
          nên có thể khác. Bạn làm trong {clock(attempt.durationSeconds)}.
        </p>
      </Flex>

      {weak.length > 0 && (
        <Flex vertical gap={8}>
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
            Nên luyện thêm
          </h2>
          <ul className="flex flex-col gap-3">
            {weak.map(({ group }) => (
              <li key={group.name} className="text-slate-700 dark:text-slate-200">
                <b>{group.name}.</b> {group.tip}
              </li>
            ))}
          </ul>
        </Flex>
      )}

      <Flex vertical gap={8}>
        <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">Theo dạng bài</h2>
        <ul>
          {groups.map(({ group, right }) => (
            <li key={group.name} className="py-1 text-slate-700 dark:text-slate-200">
              <Flex justify="space-between" gap={12}>
                <span>{group.name}</span>
                <b>
                  {right}/{group.questions.length}
                </b>
              </Flex>
            </li>
          ))}
        </ul>
      </Flex>

      <Flex vertical gap={12}>
        <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">Xem lại đề</h2>
        <Checkbox checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)}>
          Chỉ xem câu sai và câu bỏ trống
        </Checkbox>
        {groups.map(({ group, first, isRight, right }) =>
          onlyWrong && right === group.questions.length ? null : (
            <Flex key={group.name} vertical gap={12}>
              <h3 className="font-extrabold text-slate-800 dark:text-slate-100">{group.name}</h3>
              {group.text && (
                <p className="text-lg leading-loose text-slate-800 dark:text-slate-100">
                  <ExamText text={group.text} />
                </p>
              )}
              <ol className="flex flex-col gap-6">
                {group.questions.map((question, i) =>
                  onlyWrong && isRight(i) ? null : (
                    <ReviewedQuestion
                      key={i}
                      number={first + i + 1}
                      question={question}
                      answer={attempt.answers[first + i]}
                    />
                  ),
                )}
              </ol>
            </Flex>
          ),
        )}
      </Flex>
    </Flex>
  )
}
