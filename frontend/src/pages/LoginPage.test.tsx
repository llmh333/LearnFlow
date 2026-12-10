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
  it('presents a Japanese course and no sample streak on login', () => {
    renderPage(<LoginPage />)

    expect(screen.getByText(/japanese path/i)).toBeInTheDocument()
    expect(screen.queryByText(/streak/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/english/i)).not.toBeInTheDocument()
  })

  it('says English and Chinese are coming soon on register', () => {
    renderPage(<RegisterPage />)

    expect(screen.getByText(/learn japanese step by step/i)).toHaveTextContent(
      'English and Chinese are coming soon',
    )
  })
})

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
