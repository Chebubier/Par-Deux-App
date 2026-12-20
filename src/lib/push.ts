import { callUsersFunction, supabase } from './supabase'

/** Kann dieses Gerät überhaupt Push? (iPhone: nur als App vom Home-Bildschirm, ab iOS 16.4) */
export function pushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function isIos(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent)
}

async function registration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration('./')
  return existing ?? navigator.serviceWorker.register('./sw.js', { scope: './' })
}

function b64uToBytes(s: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (s.length % 4)) % 4)
  const bin = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'))
  const out = new Uint8Array(new ArrayBuffer(bin.length))
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function bytesToB64u(buf: ArrayBuffer | null): string {
  if (!buf) return ''
  let bin = ''
  new Uint8Array(buf).forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Ist dieses Gerät für den angemeldeten Spieler aktiv? */
export async function pushActive(): Promise<boolean> {
  if (!pushSupported() || Notification.permission !== 'granted') return false
  const reg = await navigator.serviceWorker.getRegistration('./')
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return false
  const { data } = await supabase.rpc('has_push_subscription', { p_endpoint: sub.endpoint })
  return data === true
}

/** Mitteilungen einschalten. Muss direkt aus einem Tipp heraus aufgerufen werden (iPhone). */
export async function enablePush(): Promise<void> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Mitteilungen wurden nicht erlaubt. Du kannst das in den iPhone-Einstellungen ändern.')
  const { data, error } = await supabase.functions.invoke('users', { body: { action: 'vapid_public_key' } })
  const key = (data as { key?: string } | null)?.key
  if (error || !key) throw new Error('Push ist auf dem Server noch nicht eingerichtet.')
  const reg = await registration()
  await navigator.serviceWorker.ready
  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(key) })
  }
  const { error: saveError } = await supabase.rpc('save_push_subscription', {
    p_endpoint: sub.endpoint,
    p_p256dh: bytesToB64u(sub.getKey('p256dh')),
    p_auth: bytesToB64u(sub.getKey('auth')),
  })
  if (saveError) throw new Error('Gerät konnte nicht gespeichert werden.')
}

/** Mitteilungen auf diesem Gerät ausschalten. */
export async function disablePush(): Promise<void> {
  const reg = await navigator.serviceWorker.getRegistration('./')
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return
  await supabase.rpc('delete_push_subscription', { p_endpoint: sub.endpoint })
  await sub.unsubscribe()
}

/** Nach dem Erstellen eines Matches: Eingeladene benachrichtigen. Fehler sind egal. */
export function notifyInvites(matchId: string): void {
  callUsersFunction({ action: 'notify_invites', match_id: matchId }).catch(() => {})
}
