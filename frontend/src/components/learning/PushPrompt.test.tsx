import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PushPrompt } from './PushPrompt'
import type { PushConfig } from '@/types/domain'

let config: PushConfig
const saved = vi.fn()

vi.mock('@/api/push', () => ({
  fetchPushConfig: () => Promise.resolve(config),
  subscribePush: (payload: unknown) => saved(payload),
  unsubscribePush: () => Promise.resolve(),
}))

const unsubscribe = vi.fn(() => Promise.resolve(true))
const subscribe = vi.fn()
let current: unknown = null

function stubBrowser(answer: NotificationPermission) {
  const worker = { pushManager: { getSubscription: () => Promise.resolve(current), subscribe } }
  vi.stubGlobal('Notification', {
    permission: 'default',
    requestPermission: () => Promise.resolve(answer),
  })
  vi.stubGlobal('PushManager', class {})
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { getRegistration: () => Promise.resolve(worker), ready: Promise.resolve(worker) },
  })
}

function renderPrompt() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <PushPrompt />
    </QueryClientProvider>,
  )
}

describe('PushPrompt', () => {
  beforeEach(() => {
    localStorage.clear()
    config = { publicKey: 'server-key' }
    current = null
    saved.mockReset().mockResolvedValue(undefined)
    subscribe.mockReset().mockImplementation(() => {
      current = {
        endpoint: 'https://push.example/1',
        unsubscribe,
        toJSON: () => ({ endpoint: 'https://push.example/1', keys: { p256dh: 'k', auth: 'a' } }),
      }
      return Promise.resolve(current)
    })
    unsubscribe.mockClear()
    stubBrowser('granted')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    Reflect.deleteProperty(navigator, 'serviceWorker')
  })

  it('subscribes this browser and tells the server', async () => {
    renderPrompt()
    fireEvent.click(await screen.findByRole('button', { name: 'Bật nhắc học' }))

    expect(await screen.findByText(/Đã bật nhắc học/)).toBeInTheDocument()
    expect(subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: 'server-key',
    })
    expect(saved).toHaveBeenCalledWith({
      endpoint: 'https://push.example/1',
      p256dh: 'k',
      auth: 'a',
    })
  })

  it('asks only once', async () => {
    const first = renderPrompt()
    fireEvent.click(await screen.findByRole('button', { name: 'Để sau' }))
    expect(screen.queryByRole('region', { name: 'Nhắc học' })).not.toBeInTheDocument()
    first.unmount()

    renderPrompt()
    await Promise.resolve()
    expect(screen.queryByRole('region', { name: 'Nhắc học' })).not.toBeInTheDocument()
  })

  it('undoes the subscription when the server could not save it', async () => {
    saved.mockRejectedValue(new Error('down'))
    renderPrompt()
    fireEvent.click(await screen.findByRole('button', { name: 'Bật nhắc học' }))

    expect(await screen.findByText(/Chưa bật được thông báo/)).toBeInTheDocument()
    expect(unsubscribe).toHaveBeenCalled()
  })

  it('stays silent when the server has no push keys', async () => {
    config = { publicKey: null }
    const { container } = renderPrompt()

    await waitFor(() => expect(container).toBeEmptyDOMElement())
  })
})
