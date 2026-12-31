import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Flex, Spin } from 'antd'
import { ApiError } from '@/api/client'
import { ProNotice } from '@/components/billing/ProNotice'
import { ExamPlayer } from '@/components/exam/ExamPlayer'
import { ExamResult } from '@/components/exam/ExamResult'
import { Button } from '@/components/ui/Button'
import { useExam, useSubmitExam } from '@/hooks/useExams'
import { closeSection, loadRun, newRun, questionsOf, saveRun, type ExamRun } from '@/lib/exam'
import { useAuthStore } from '@/stores/authStore'
import type { Exam } from '@/types/domain'

function Intro({ exam, onStart }: { exam: Exam; onStart: () => void }) {
  const { paper } = exam
  return (
    <Flex vertical gap={16} className="text-slate-700 dark:text-slate-200">
      <p>
        {questionsOf(paper).length} câu, chia làm {paper.sections.length} phần như kỳ thi JLPT. Đề
        do LearnFlow tự soạn, chưa có giáo viên duyệt.
      </p>
      <ul className="list-disc pl-5">
        {paper.sections.map((s) => (
          <li key={s.name}>
            {s.name}: {s.minutes} phút
          </li>
        ))}
      </ul>
      <ul className="list-disc pl-5">
        <li>Hết giờ thì phần đó tự đóng. Giữa hai phần bạn được nghỉ.</li>
        <li>Đáp án và lời giải hiện sau khi nộp cả bài.</li>
        <li>Lỡ đóng trang, bạn mở lại trên máy này là làm tiếp được, nhưng đồng hồ vẫn chạy.</li>
      </ul>
      <Button type="button" variant="primary" onClick={onStart}>
        Bắt đầu thi
      </Button>
    </Flex>
  )
}

function ExamView({ exam }: { exam: Exam }) {
  const { paper, attempts } = exam
  const userId = useAuthStore((s) => s.user?.id)
  const [run, setRun] = useState<ExamRun | null>(() => loadRun(userId, paper))
  const [again, setAgain] = useState(false)
  const submit = useSubmitExam(paper.key)

  useEffect(() => saveRun(userId, paper.key, run), [userId, paper.key, run])

  function start(from: ExamRun) {
    const minutes = paper.sections[from.section].minutes
    setRun({ ...from, endsAt: Date.now() + minutes * 60_000 })
  }

  function handIn(finished: ExamRun) {
    submit.mutate(
      {
        answers: finished.answers,
        listening: !finished.noListening,
        durationSeconds: finished.seconds,
      },
      {
        onSuccess: () => {
          setRun(null)
          setAgain(false)
          window.scrollTo(0, 0)
        },
      },
    )
  }

  /** Goes on to `next`, and hands the exam in after its last section. */
  function advance(next: ExamRun) {
    setRun(next)
    if (next.section === paper.sections.length) handIn(next)
  }

  if (run && run.section >= paper.sections.length) {
    return submit.isPending ? (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    ) : (
      <Flex vertical gap={16}>
        <Alert
          type="warning"
          showIcon
          message="Bài thi chưa được nộp"
          description="Bài làm vẫn còn trên máy này. Bạn kiểm tra mạng rồi nộp lại nhé."
        />
        <Button type="button" variant="primary" onClick={() => handIn(run)}>
          Nộp bài
        </Button>
      </Flex>
    )
  }
  if (run) {
    return (
      <ExamPlayer
        key={run.section}
        paper={paper}
        run={run}
        onChange={(change) => setRun((r) => r && change(r))}
        onStart={() => start(run)}
        onSkip={() => advance({ ...run, section: run.section + 1, noListening: true })}
        onClose={() => advance(closeSection(paper, run, Date.now()))}
        onQuit={() => setRun(null)}
      />
    )
  }
  if (attempts.length === 0 || again) {
    return <Intro exam={exam} onStart={() => start(newRun(paper))} />
  }
  return (
    <Flex vertical gap={24}>
      <ExamResult key={attempts[0].id} paper={paper} attempt={attempts[0]} />
      {attempts.length > 1 && (
        <Flex vertical gap={8} className="text-slate-700 dark:text-slate-200">
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
            Các lần trước
          </h2>
          <ul>
            {attempts.slice(1).map((a) => (
              <li key={a.id} className="py-1">
                <Flex justify="space-between" gap={12}>
                  <span>{new Date(a.finishedAt).toLocaleDateString('vi-VN')}</span>
                  <b>
                    {a.listeningScore === null
                      ? `${a.languageScore}/120, chưa thi nghe`
                      : `${a.languageScore + a.listeningScore}/180`}
                  </b>
                </Flex>
              </li>
            ))}
          </ul>
        </Flex>
      )}
      <Button type="button" variant="primary" onClick={() => setAgain(true)}>
        Thi lại
      </Button>
    </Flex>
  )
}

/** A mock exam (D127): start, sit it section by section, then the report. */
export function ExamPage() {
  const { examKey = '' } = useParams()
  const navigate = useNavigate()
  const exam = useExam(examKey)
  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-2xl px-4 py-6">
      <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
        {exam.data?.paper.title ?? 'Đề thi thử'}
      </h1>
      {exam.isLoading ? (
        <Flex justify="center" className="py-16">
          <Spin />
        </Flex>
      ) : exam.data ? (
        <ExamView exam={exam.data} />
      ) : (
        <>
          {exam.error instanceof ApiError && exam.error.status === 403 ? (
            <ProNotice />
          ) : (
            <Alert type="error" showIcon message="Chưa tải được đề thi." />
          )}
          <Button type="button" variant="secondary" onClick={() => navigate('/practice')}>
            Về trang Luyện tập
          </Button>
        </>
      )}
    </Flex>
  )
}
