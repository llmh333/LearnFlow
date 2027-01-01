import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { createMemoryRouter, RouterProvider, useParams } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppLayout } from './AppLayout'
import { StudyLanguageProvider, useStudyLanguage } from '@/hooks/useLanguages'

// The server side of the switch: everything but the HTTP calls is the real code.
let serverLanguage = 'ja'
let todayFails = false
const COURSE: Record<string, string> = { ja: 'ja.course.n5', en: 'en.course.a1' }
const profile = () => ({ studyLanguage: serverLanguage, onboardedAt: '2026-12-01T00:00:00Z' })

vi.mock('@/api/account', () => ({
  fetchProfile: vi.fn(async () => profile()),
  updateProfile: vi.fn(async ({ studyLanguage }: { studyLanguage: string }) => {
    serverLanguage = studyLanguage
    return profile()
  }),
}))
vi.mock('@/api/languages', () => ({
  fetchLanguages: vi.fn(async () => [
    { id: 3, code: 'ja', name: 'Japanese', speechLocale: 'ja-JP' },
    { id: 1, code: 'en', name: 'English', speechLocale: 'en-US' },
  ]),
}))
vi.mock('@/api/learning', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/learning')>()),
  fetchToday: vi.fn(async () => {
    if (todayFails) throw new Error('offline')
    return { courseKey: COURSE[serverLanguage], courseTitle: 'Course', steps: [], streak: null }
  }),
  fetchLearnerProgress: vi.fn(async () => ({ courses: [], lastWeek: [], streak: null })),
}))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: null, logout: vi.fn() }) }))
vi.mock('@/hooks/useHealth', () => ({ useHealth: () => ({ data: undefined }) }))
vi.mock('@/components/account/ProfileDialog', () => ({ ProfileDialog: () => null }))

/** Every combination of page and language that was ever drawn. */
const drawn = new Set<string>()

/** Stands in for a page that is half way through something. */
function CountingPage() {
  const { code } = useStudyLanguage()
  const [step, setStep] = useState(1)
  const cards = useQuery({ queryKey: ['cards'], queryFn: async () => `cards of ${serverLanguage}` })
  return (
    <button type="button" onClick={() => setStep(step + 1)}>
      {code} step {step}: {cards.data ?? 'loading'}
    </button>
  )
}

function CourseProbe() {
  const { code } = useStudyLanguage()
  const { courseKey } = useParams()
  drawn.add(`${code} ${courseKey}`)
  return <p>course {courseKey}</p>
}

function renderApp(path: string) {
  const router = createMemoryRouter(
    [
      {
        element: (
          <StudyLanguageProvider>
            <AppLayout />
          </StudyLanguageProvider>
        ),
        children: [
          { path: 'review', element: <CountingPage /> },
          { path: 'courses', element: <p>course list</p> },
          { path: 'courses/:courseKey', element: <CourseProbe /> },
          { path: 'lessons/:lessonKey', element: <p>lesson</p> },
        ],
      },
    ],
    { initialEntries: ['/today-before', path], initialIndex: 1 },
  )
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

async function switchToEnglish() {
  fireEvent.click(await screen.findByRole('button', { name: /khoá đang học: tiếng nhật/i }))
  const english = await screen.findByRole('radio', { name: /tiếng anh/i })
  await waitFor(() => expect(english).toBeEnabled())
  fireEvent.click(english)
  await screen.findByRole('button', { name: /khoá đang học: tiếng anh/i })
}

describe('switching the study language', () => {
  beforeEach(() => {
    serverLanguage = 'ja'
    todayFails = false
    drawn.clear()
  })

  it('stays on the page and starts it again in the new language', async () => {
    const router = renderApp('/review?limit=5')
    fireEvent.click(await screen.findByRole('button', { name: 'ja step 1: cards of ja' }))
    expect(screen.getByRole('button', { name: 'ja step 2: cards of ja' })).toBeInTheDocument()

    await switchToEnglish()

    expect(await screen.findByRole('button', { name: 'en step 1: cards of en' })).toBeVisible()
    expect(router.state.location.pathname + router.state.location.search).toBe('/review')
  })

  it('opens the matching course, never the old one under the new language', async () => {
    const router = renderApp('/courses/ja.course.n5')
    await screen.findByText('course ja.course.n5')

    await switchToEnglish()

    expect(await screen.findByText('course en.course.a1')).toBeInTheDocument()
    expect(router.state.historyAction).toBe('REPLACE')
    expect(drawn).not.toContain('en ja.course.n5')
  })

  it('falls back to the course list when the current course cannot be read', async () => {
    renderApp('/lessons/ja.n5.u01.l01')
    await screen.findByText('lesson')
    await screen.findByRole('button', { name: /khoá đang học: tiếng nhật/i })
    todayFails = true

    await switchToEnglish()

    expect(await screen.findByText('course list')).toBeInTheDocument()
  })
})
