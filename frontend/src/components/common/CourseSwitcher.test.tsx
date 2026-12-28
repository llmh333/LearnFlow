import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CourseSwitcher } from './CourseSwitcher'

const changeLanguage = vi.fn()
let enabled = [{ id: 3, code: 'ja', name: 'Japanese', speechLocale: 'ja-JP' }]

vi.mock('@/hooks/useLanguages', () => ({
  useLanguages: () => ({ data: enabled }),
  useStudyLanguage: () => ({ code: 'ja', separatesWords: false, usesKana: true }),
}))

vi.mock('@/hooks/useAccount', () => ({
  useChangeStudyLanguage: () => ({ mutate: changeLanguage, isPending: false }),
}))

vi.mock('@/hooks/useLearning', () => ({
  useToday: () => ({ data: { courseKey: 'ja.course.n5', courseTitle: 'Sơ cấp N5' } }),
}))

function renderComponent() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<CourseSwitcher />} />
        <Route path="/onboarding" element={<div>Onboarding Wizard Page</div>} />
        <Route path="/courses" element={<div>Learning Path Page</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

const open = () =>
  fireEvent.click(screen.getByRole('button', { name: /current course: japanese/i }))

describe('CourseSwitcher', () => {
  beforeEach(() => {
    changeLanguage.mockClear()
    enabled = [{ id: 3, code: 'ja', name: 'Japanese', speechLocale: 'ja-JP' }]
  })

  it("shows the profile's study language and the level of the current course", () => {
    renderComponent()

    expect(screen.getByRole('button', { name: /current course: japanese/i })).toBeInTheDocument()
    expect(screen.getByText('N5')).toBeInTheDocument()
  })

  it('lists English and Chinese as coming soon and cannot select them', () => {
    renderComponent()
    open()

    expect(screen.getByText('Course & Level Switcher')).toBeInTheDocument()
    expect(screen.getAllByText('Coming soon')).toHaveLength(2)
    expect(screen.getByRole('radio', { name: /chinese/i })).toBeDisabled()
    expect(screen.getByRole('radio', { name: /english/i })).toBeDisabled()
  })

  it('switches the study language on the server and closes once that succeeded', () => {
    enabled = [...enabled, { id: 4, code: 'en', name: 'English', speechLocale: 'en-US' }]
    renderComponent()
    open()

    fireEvent.click(screen.getByRole('radio', { name: /english/i }))

    expect(changeLanguage).toHaveBeenCalledWith('en', expect.anything())
    const trigger = screen.getByRole('button', { name: /current course: japanese/i })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    act(() => changeLanguage.mock.calls[0][1].onSuccess())
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('shows the current course and opens the learning path', () => {
    renderComponent()
    open()

    expect(screen.getByText('Sơ cấp N5')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Open path' }))
    expect(screen.getByText('Learning Path Page')).toBeInTheDocument()
  })

  it('navigates to /onboarding when clicking full setup button', () => {
    renderComponent()
    open()

    fireEvent.click(screen.getByRole('button', { name: /full level placement & goal setup/i }))

    expect(screen.getByText('Onboarding Wizard Page')).toBeInTheDocument()
  })
})
