import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/client'
import * as learningApi from '@/api/learning'
import { UnitTaskPage } from './UnitTaskPage'
import type { UnitTask } from '@/types/domain'

vi.mock('@/api/learning')
vi.mock('@/lib/speech', async (original) => ({
  ...(await original<typeof import('@/lib/speech')>()),
  isSpeechSupported: () => true,
}))
const api = vi.mocked(learningApi)

const sentence = (id: number, text: string, translationVi: string) => ({
  id,
  key: `s${id}`,
  text,
  reading: null,
  furigana: null,
  translationVi,
})

const TASK: UnitTask = {
  unitKey: 'u1',
  title: 'Đồ ăn',
  steps: ['Gọi một món.', 'Hỏi giá.'],
  listen: [sentence(1, 'The soup is two dollars.', 'Súp giá hai đô la.')],
  model: [sentence(2, 'I would like some soup.', 'Tôi muốn một ít súp.')],
}

function renderPage() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={['/courses/c1/units/u1/task']}>
        <Routes>
          <Route path="/courses/:courseKey/units/:unitKey/task" element={<UnitTaskPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const rate = (criterion: string, label: string) =>
  fireEvent.click(within(screen.getByLabelText(criterion)).getByText(label))

describe('UnitTaskPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.fetchUnitTask.mockResolvedValue(TASK)
  })

  it('hides every sentence until the learner asks for the sample', async () => {
    renderPage()
    expect(await screen.findByText('Gọi một món.')).toBeInTheDocument()
    expect(
      within(screen.getByRole('group', { name: 'Phần nghe' })).getByRole('button'),
    ).toBeEnabled()
    expect(screen.queryByText(/soup/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Xem câu mẫu' }))
    expect(screen.getByText('The soup is two dollars.')).toBeInTheDocument()
    expect(screen.getByText('I would like some soup.')).toBeInTheDocument()
  })

  it('passes at 6 points, but never with wrong information', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Xem câu mẫu' }))
    rate('Làm đủ các bước', 'Được')
    rate('Nói đúng thông tin', 'Chưa')
    rate('Dùng được mẫu câu của chương', 'Được')
    expect(screen.queryByText(/8 điểm/)).not.toBeInTheDocument()
    rate('Người nghe hiểu được', 'Được')
    expect(screen.getByText('Chưa đạt: 6/8 điểm')).toBeInTheDocument()

    rate('Nói đúng thông tin', 'Một phần')
    expect(screen.getByText('Đạt: 7/8 điểm')).toBeInTheDocument()
    expect(screen.getByText(/chú ý: nói đúng thông tin/)).toBeInTheDocument()
  })

  it('counts right words when the task is only words', async () => {
    api.fetchUnitTask.mockResolvedValue({
      ...TASK,
      listen: [sentence(1, 'うみ', 'biển')],
      model: [sentence(2, 'ひと', 'người')],
    })
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Xem câu mẫu' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'うみ' }))
    expect(screen.getByText(/Đúng 1\/2/)).toBeInTheDocument()
    expect(screen.queryByText(/Nói chuyện với AI/)).not.toBeInTheDocument()
  })

  it('says so when the unit is not finished', async () => {
    api.fetchUnitTask.mockRejectedValue(new ApiError(409, 'Unit not finished yet: u1'))
    renderPage()
    expect(await screen.findByText(/Bạn học xong các bài trong chương/)).toBeInTheDocument()
  })
})
