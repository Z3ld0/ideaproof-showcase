export type PwaLanguage = 'en-CA' | 'es-MX' | 'fr-CA'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const BASE_PATH = import.meta.env.BASE_URL
// Background fallback for a continuously visible tab, aligned with the
// registration staleness interval in W3C Service Workers §2.3.
const UPDATE_POLL_INTERVAL_MS = 86400 * 1000

let registrationPromise: Promise<boolean> | null = null
let serviceWorkerRegistration: ServiceWorkerRegistration | null = null
let waitingWorker: ServiceWorker | null = null
let announcedWaitingWorker: ServiceWorker | null = null
let updateCheckInFlight: Promise<void> | null = null
let updateChecksStarted = false
let foregroundCheckQueued = false

const updateListeners = new Set<() => void>()
const installListeners = new Set<(available: boolean) => void>()
let installPromptEvent: InstallPromptEvent | null = null
let installEventsBound = false

function isLocalhost(): boolean {
  const hostname = window.location.hostname.replace(/^\[|\]$/g, '')
  return (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname === '127.0.0.1' ||
    hostname === '::1'
  )
}

function canUseServiceWorker(): boolean {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator))
    return false
  const local = isLocalhost()
  return (import.meta.env.PROD || local) && (window.isSecureContext || local)
}

function notifyUpdateAvailable(worker: ServiceWorker): void {
  waitingWorker = worker
  if (announcedWaitingWorker === worker) return
  announcedWaitingWorker = worker
  for (const callback of updateListeners) callback()
}

function bindRegistration(registration: ServiceWorkerRegistration): void {
  serviceWorkerRegistration = registration

  if (registration.waiting) {
    notifyUpdateAvailable(registration.waiting)
  }

  const watchInstall = () => {
    const installing = registration.installing
    if (!installing) return

    installing.addEventListener('statechange', () => {
      if (installing.state === 'installed' && registration.active) {
        notifyUpdateAvailable(installing)
      }
    })
  }
  if (registration.installing) watchInstall()
  registration.addEventListener('updatefound', watchInstall)
}

function startUpdateChecks(registration: ServiceWorkerRegistration): void {
  if (!updateChecksStarted) {
    updateChecksStarted = true
    bindUpdateChecks(registration)
  }
}

function bindUpdateChecks(registration: ServiceWorkerRegistration): void {
  const check = (): Promise<void> => {
    if (
      !navigator.onLine ||
      document.visibilityState !== 'visible' ||
      registration.installing ||
      registration.waiting ||
      waitingWorker
    ) {
      return Promise.resolve()
    }

    if (updateCheckInFlight) return updateCheckInFlight
    updateCheckInFlight = registration
      .update()
      .then(() => undefined)
      .catch(() => undefined)
      .finally(() => {
        updateCheckInFlight = null
      })
    return updateCheckInFlight
  }

  const checkOnForeground = (): void => {
    if (foregroundCheckQueued) return
    foregroundCheckQueued = true
    window.setTimeout(() => {
      foregroundCheckQueued = false
      void check()
    }, 0)
  }

  void check()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkOnForeground()
  })
  window.addEventListener('focus', checkOnForeground)
  window.addEventListener('online', checkOnForeground)
  window.addEventListener('pageshow', checkOnForeground)
  document.querySelector('nav')?.addEventListener('click', checkOnForeground)
  window.setInterval(() => void check(), UPDATE_POLL_INTERVAL_MS)
}

function waitForActiveWorker(
  registration: ServiceWorkerRegistration,
): Promise<boolean> {
  if (registration.active) return Promise.resolve(true)

  const installing = registration.installing
  if (!installing) return Promise.resolve(false)

  return new Promise((resolve) => {
    const checkState = (): void => {
      if (registration.active) {
        installing.removeEventListener('statechange', checkState)
        resolve(true)
      } else if (installing.state === 'redundant') {
        installing.removeEventListener('statechange', checkState)
        resolve(false)
      }
    }

    installing.addEventListener('statechange', checkState)
    checkState()
  })
}

export function registerPwa(): Promise<boolean> {
  if (registrationPromise) return registrationPromise

  registrationPromise = (async () => {
    if (!canUseServiceWorker()) return false

    try {
      const registration = await navigator.serviceWorker.register(
        `${BASE_PATH}sw.js`,
        {
          scope: BASE_PATH,
          updateViaCache: 'none',
        },
      )
      bindRegistration(registration)

      const isActive = await waitForActiveWorker(registration)
      if (!isActive || !registration.active) return false
      startUpdateChecks(registration)

      return (
        registration.scope === new URL(BASE_PATH, window.location.origin).href
      )
    } catch {
      return false
    }
  })()

  return registrationPromise
}

export function setManifest(lang: PwaLanguage): void {
  if (typeof document === 'undefined') return

  let link = document.getElementById('manifest') as HTMLLinkElement | null
  if (!link) {
    link = document.createElement('link')
    link.id = 'manifest'
    link.rel = 'manifest'
    document.head.append(link)
  }

  link.href = `${BASE_PATH}manifest.${lang}.webmanifest`
}

export function onInstallChange(
  callback: (available: boolean) => void,
): () => void {
  if (typeof window === 'undefined') return () => undefined

  installListeners.add(callback)
  callback(Boolean(installPromptEvent))

  if (!installEventsBound) {
    installEventsBound = true
    window.addEventListener('beforeinstallprompt', (event) => {
      const installEvent = event as InstallPromptEvent
      installEvent.preventDefault()
      installPromptEvent = installEvent
      for (const listener of installListeners) listener(true)
    })
    window.addEventListener('appinstalled', () => {
      installPromptEvent = null
      for (const listener of installListeners) listener(false)
    })
  }

  return () => installListeners.delete(callback)
}

export async function installApp(): Promise<boolean> {
  const promptEvent = installPromptEvent
  if (!promptEvent) return false

  installPromptEvent = null
  for (const listener of installListeners) listener(false)

  try {
    await promptEvent.prompt()
    return (await promptEvent.userChoice).outcome === 'accepted'
  } catch {
    return false
  }
}

export function onUpdate(callback: () => void): () => void {
  updateListeners.add(callback)
  const existingWaitingWorker =
    serviceWorkerRegistration?.waiting ?? waitingWorker
  if (existingWaitingWorker && existingWaitingWorker.state !== 'activated') {
    waitingWorker = existingWaitingWorker
    announcedWaitingWorker = existingWaitingWorker
    callback()
  }
  void registerPwa()
  return () => updateListeners.delete(callback)
}

export async function applyUpdate(): Promise<void> {
  if (!(await registerPwa())) throw new Error('Worker unavailable')

  const registration = serviceWorkerRegistration
  const worker = registration?.waiting ?? waitingWorker
  if (!registration || !worker) throw new Error('Worker unavailable')

  if (worker.state === 'activated' || worker.state === 'redundant') {
    window.location.reload()
    return
  }

  await new Promise<void>((resolve) => {
    const onControllerChange = (): void => {
      if (registration.active !== worker && worker.state !== 'activated') return
      navigator.serviceWorker.removeEventListener(
        'controllerchange',
        onControllerChange,
      )
      window.location.reload()
      resolve()
    }

    navigator.serviceWorker.addEventListener(
      'controllerchange',
      onControllerChange,
    )
    worker.postMessage({ type: 'IDEAPROOF_APPLY_UPDATE' })
  })
}
