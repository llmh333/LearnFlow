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

describe('Mock Mode entry on the sign-in pages', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('is offered in a development build', () => {
    vi.stubEnv('DEV', true)
    renderPage(<LoginPage />)

    expect(screen.getByRole('button', { name: /explore in mock mode/i })).toBeInTheDocument()
  })

  it('is hidden on login in a production build', () => {
    vi.stubEnv('DEV', false)
    vi.stubEnv('VITE_USE_MOCK', 'false')
    renderPage(<LoginPage />)

    expect(screen.queryByRole('button', { name: /explore in mock mode/i })).not.toBeInTheDocument()
  })

  it('is hidden on register in a production build', () => {
    vi.stubEnv('DEV', false)
    vi.stubEnv('VITE_USE_MOCK', 'false')
    renderPage(<RegisterPage />)

    expect(screen.queryByRole('button', { name: /explore in mock mode/i })).not.toBeInTheDocument()
  })
})
