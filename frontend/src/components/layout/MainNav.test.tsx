import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { MainNav } from './MainNav'

describe('MainNav', () => {
  it('links the four main sections in both the bottom bar and the side rail', () => {
    render(
      <MemoryRouter initialEntries={['/today']}>
        <MainNav />
      </MemoryRouter>,
    )

    for (const [name, href] of [
      ['Today', '/today'],
      ['Path', '/courses'],
      ['Review', '/review'],
      ['Me', '/me'],
    ]) {
      const links = screen.getAllByRole('link', { name: new RegExp(name) })
      expect(links).toHaveLength(2)
      expect(links[0]).toHaveAttribute('href', href)
    }
  })
})
