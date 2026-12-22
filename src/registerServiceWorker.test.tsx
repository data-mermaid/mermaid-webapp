import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import * as Sentry from '@sentry/react'
import { toast } from 'react-toastify'
import { isStorageUnavailableError, registerServiceWorker } from './registerServiceWorker'

vi.mock('@sentry/react', () => ({ captureException: vi.fn() }))
vi.mock('react-toastify', () => ({ toast: { error: vi.fn(), info: vi.fn() }, Slide: vi.fn() }))
vi.mock('../i18n', () => ({
  default: { isInitialized: true, t: (key: string) => key, on: vi.fn() },
}))

const storageError = new TypeError(
  "Failed to register a ServiceWorker for scope ('https://app.datamermaid.org/') with script " +
    "('https://app.datamermaid.org/service-worker.js'): Failed to access storage.",
)

const register = vi.fn()

beforeEach(() => {
  vi.stubEnv('PROD', true)
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { controller: null, addEventListener: vi.fn(), register },
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
  delete (navigator as { serviceWorker?: unknown }).serviceWorker
})

const registerAndLoad = async () => {
  // Run the load handler directly so handlers from earlier tests don't fire again
  const addWindowListener = vi.spyOn(window, 'addEventListener')
  registerServiceWorker()
  const onLoad = addWindowListener.mock.calls.find(([type]) => type === 'load')?.[1] as () => void
  addWindowListener.mockRestore()
  onLoad()
  // Let the rejected register() promise reach its catch handler
  await vi.waitFor(() => expect(toast.error).toHaveBeenCalled())
}

test('isStorageUnavailableError matches only the storage access failure', () => {
  expect(isStorageUnavailableError(storageError)).toBe(true)
  expect(isStorageUnavailableError(new TypeError('Failed to register a ServiceWorker'))).toBe(false)
  expect(isStorageUnavailableError(undefined)).toBe(false)
  expect(isStorageUnavailableError('Failed to access storage')).toBe(false)
})

test('reports a storage access failure as a warning and still shows the toast', async () => {
  register.mockRejectedValue(storageError)

  await registerAndLoad()

  expect(Sentry.captureException).toHaveBeenCalledTimes(1)
  expect(Sentry.captureException).toHaveBeenCalledWith(storageError, {
    level: 'warning',
    tags: { sw_failure: 'storage_unavailable' },
    extra: { isNavigatorOnline: navigator.onLine, visibilityState: document.visibilityState },
  })
  expect(toast.error).toHaveBeenCalledTimes(1)
})

test('reports any other registration failure as an error, as before', async () => {
  const error = new TypeError('Failed to register a ServiceWorker: script evaluation failed')
  register.mockRejectedValue(error)

  await registerAndLoad()

  expect(Sentry.captureException).toHaveBeenCalledTimes(1)
  expect(Sentry.captureException).toHaveBeenCalledWith(error, {
    extra: { isNavigatorOnline: navigator.onLine, visibilityState: document.visibilityState },
  })
  expect(toast.error).toHaveBeenCalledTimes(1)
})
