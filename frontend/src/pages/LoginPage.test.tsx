import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LoginPage } from './LoginPage'
import { RegisterPage } from './RegisterPage'

function renderPage(page: React.ReactElement) {
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('Sign-in page copy', () => {
  it('keeps the three languages, says all are open and shows no sample streak', () => {
    renderPage(<LoginPage />)

    expect(screen.getByText('English • 中文 • 日本語')).toBeInTheDocument()
    expect(screen.getByText(/tiếng nhật, tiếng anh hoặc tiếng trung/i)).toBeInTheDocument()
    expect(screen.queryByText(/ngày liên tiếp/i)).not.toBeInTheDocument()
  })

  it('names the three courses on register', () => {
    renderPage(<RegisterPage />)

    expect(screen.getByText(/học tiếng nhật/i)).toHaveTextContent('tiếng Trung')
  })
})

describe('Mock Mode entry on the sign-in pages', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('is offered in a development build', () => {
    vi.stubEnv('DEV', true)
    renderPage(<LoginPage />)

    expect(screen.getByRole('button', { name: /dùng thử với dữ liệu giả/i })).toBeInTheDocument()
  })

  it('is hidden on login in a production build', () => {
    vi.stubEnv('DEV', false)
    vi.stubEnv('VITE_USE_MOCK', 'false')
    renderPage(<LoginPage />)

    expect(
      screen.queryByRole('button', { name: /dùng thử với dữ liệu giả/i }),
    ).not.toBeInTheDocument()
  })

  it('is hidden on register in a production build', () => {
    vi.stubEnv('DEV', false)
    vi.stubEnv('VITE_USE_MOCK', 'false')
    renderPage(<RegisterPage />)

    expect(
      screen.queryByRole('button', { name: /dùng thử với dữ liệu giả/i }),
    ).not.toBeInTheDocument()
  })
})
