import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CourseSwitcher } from './CourseSwitcher'

const changeLanguage = vi.fn()
let openPage: () => Promise<void>
const onNavigate = vi.fn()
let enabled = [{ id: 3, code: 'ja', name: 'Japanese', speechLocale: 'ja-JP' }]

vi.mock('@/hooks/useLanguages', () => ({
  useLanguages: () => ({ data: enabled }),
  useStudyLanguage: () => ({ code: 'ja', separatesWords: false, usesKana: true }),
}))

vi.mock('@/hooks/useAccount', () => ({
  useChangeStudyLanguage: (open: () => Promise<void>) => {
    openPage = open
    return { mutate: changeLanguage, isPending: false }
  },
}))

vi.mock('@/hooks/useLearning', () => ({
  useToday: () => ({ data: { courseKey: 'ja.course.n5', courseTitle: 'Sơ cấp N5' } }),
}))

function renderComponent() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<CourseSwitcher onNavigate={onNavigate} />} />
        <Route path="/onboarding" element={<div>Onboarding Wizard Page</div>} />
        <Route path="/courses" element={<div>Learning Path Page</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

const open = () =>
  fireEvent.click(screen.getByRole('button', { name: /khoá đang học: tiếng nhật/i }))

describe('CourseSwitcher', () => {
  beforeEach(() => {
    changeLanguage.mockClear()
    onNavigate.mockClear()
    enabled = [{ id: 3, code: 'ja', name: 'Japanese', speechLocale: 'ja-JP' }]
  })

  it("shows the profile's study language and the level of the current course", () => {
    renderComponent()

    expect(screen.getByRole('button', { name: /khoá đang học: tiếng nhật/i })).toBeInTheDocument()
    expect(screen.getByText('N5')).toBeInTheDocument()
  })

  it('lists English and Chinese as coming soon and cannot select them', () => {
    renderComponent()
    open()

    expect(screen.getByText('Đổi ngôn ngữ')).toBeInTheDocument()
    expect(screen.getAllByText('Sắp có')).toHaveLength(2)
    expect(
      screen.getByRole('radio', {
        name: /tiếng trung/i,
      }),
    ).toBeDisabled()
    expect(screen.getByRole('radio', { name: /tiếng anh/i })).toBeDisabled()
  })

  it('switches the study language on the server, then closes and stays on the page', async () => {
    enabled = [...enabled, { id: 4, code: 'en', name: 'English', speechLocale: 'en-US' }]
    renderComponent()
    open()

    fireEvent.click(screen.getByRole('radio', { name: /tiếng anh/i }))

    expect(changeLanguage).toHaveBeenCalledWith('en', expect.anything())
    const trigger = screen.getByRole('button', { name: /khoá đang học: tiếng nhật/i })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(onNavigate).not.toHaveBeenCalled()
    await act(openPage)
    act(() => changeLanguage.mock.calls[0][1].onSuccess())
    expect(onNavigate).toHaveBeenCalled()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Learning Path Page')).not.toBeInTheDocument()
  })

  it('shows the current course and opens the learning path', () => {
    renderComponent()
    open()

    expect(screen.getByText('Sơ cấp N5')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Mở lộ trình' }))
    expect(screen.getByText('Learning Path Page')).toBeInTheDocument()
  })

  it('navigates to /onboarding when clicking full setup button', () => {
    renderComponent()
    open()

    fireEvent.click(screen.getByRole('button', { name: /Chọn lại điểm bắt đầu/i }))

    expect(screen.getByText('Onboarding Wizard Page')).toBeInTheDocument()
  })
})
