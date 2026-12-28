import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as pushApi from '@/api/push'
import {
  browserPush,
  isPushSupported,
  subscribeBrowser,
  unsubscribeBrowser,
  type BrowserPush,
} from '@/lib/webPush'

export const pushKeys = {
  all: ['push'] as const,
  config: () => [...pushKeys.all, 'config'] as const,
  browser: () => [...pushKeys.all, 'browser'] as const,
}

/** Study reminders in this browser: whether they can be offered, are on, and switching them. */
export function usePush() {
  const queryClient = useQueryClient()
  const supported = isPushSupported()
  const config = useQuery({
    queryKey: pushKeys.config(),
    queryFn: pushApi.fetchPushConfig,
    staleTime: Infinity,
    enabled: supported,
  })
  const browser = useQuery({
    queryKey: pushKeys.browser(),
    queryFn: browserPush,
    enabled: supported,
  })
  const setBrowser = (state: BrowserPush) => queryClient.setQueryData(pushKeys.browser(), state)
  const publicKey = config.data?.publicKey ?? null

  /** Resolves to false when the learner refused the browser's question. */
  const enable = useMutation({
    mutationFn: async () => {
      const subscription = await subscribeBrowser(publicKey!)
      if (!subscription) return false
      try {
        await pushApi.subscribePush(subscription)
      } catch (error) {
        // The server does not know this browser, so it must not look switched on.
        await unsubscribeBrowser()
        throw error
      }
      return true
    },
    onSuccess: (on) => setBrowser(on ? 'on' : 'off'),
    onError: () => setBrowser('off'),
  })

  const disable = useMutation({
    mutationFn: async () => {
      const endpoint = await unsubscribeBrowser()
      if (endpoint) await pushApi.unsubscribePush(endpoint)
    },
    // Without its subscription the browser shows nothing, even if the server was not told.
    onSettled: () => setBrowser('off'),
  })

  return {
    available: publicKey !== null && (browser.data === 'on' || browser.data === 'off'),
    on: browser.data === 'on',
    enable,
    disable,
  }
}
