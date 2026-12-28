import type { SubscribePushPayload } from '@/api/push'

/** The browser half of Web Push; everything here is false or null where it is not supported. */
export function isPushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

/** iPhone and iPad allow push only to a site added to the home screen. */
export function needsHomeScreen(): boolean {
  return !isPushSupported() && /iPhone|iPad|iPod/.test(navigator.userAgent)
}

/** Null when no service worker runs, as in the dev server: `ready` would then wait forever. */
async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!isPushSupported()) return null
  return (await navigator.serviceWorker.getRegistration()) ? navigator.serviceWorker.ready : null
}

export type BrowserPush = 'unsupported' | 'off' | 'on'

export async function browserPush(): Promise<BrowserPush> {
  const worker = await registration()
  if (!worker) return 'unsupported'
  return (await worker.pushManager.getSubscription()) ? 'on' : 'off'
}

/** Asks for permission; null when the learner says no. Call it straight from a click. */
export async function subscribeBrowser(publicKey: string): Promise<SubscribePushPayload | null> {
  if ((await Notification.requestPermission()) !== 'granted') return null
  const worker = await registration()
  if (!worker) return null
  // A leftover subscription may belong to an older server key, which would make subscribe() fail.
  await (await worker.pushManager.getSubscription())?.unsubscribe()
  const subscription = await worker.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  })
  const { endpoint, keys } = subscription.toJSON()
  return { endpoint: endpoint!, p256dh: keys!.p256dh, auth: keys!.auth }
}

/** Returns the endpoint that stopped working, for the server to forget. */
export async function unsubscribeBrowser(): Promise<string | null> {
  const subscription = await (await registration())?.pushManager.getSubscription()
  if (!subscription) return null
  await subscription.unsubscribe()
  return subscription.endpoint
}
