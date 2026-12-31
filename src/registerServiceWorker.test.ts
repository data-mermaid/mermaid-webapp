import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import * as Sentry from '@sentry/react'
import { toast } from 'react-toastify'
import { handleRegistrationError } from './registerServiceWorker'

vi.mock('@sentry/react', () => ({ captureException: vi.fn(), captureMessage: vi.fn() }))
vi.mock('react-toastify', () => ({ toast: { error: vi.fn(), info: vi.fn() }, Slide: {} }))
vi.mock('../i18n', () => ({
  default: { isInitialized: true, t: (key: string) => key, on: vi.fn() },
}))

const register = vi.fn()
const getRegistration = vi.fn()

const abortError = () =>
  new DOMException(
    "Failed to register a ServiceWorker for scope ('https://app.datamermaid.org/'): Operation has been aborted",
    'AbortError',
  )

const setVisibilityState = (state: DocumentVisibilityState) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state)
}

beforeEach(() => {
  vi.useFakeTimers()
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { register, getRegistration },
  })
  setVisibilityState('visible')
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

test('retries an aborted registration and stays quiet when the retry succeeds', async () => {
  register.mockResolvedValueOnce({})

  const handled = handleRegistrationError(abortError())
  await vi.advanceTimersByTimeAsync(3000)
  await handled

  expect(register).toHaveBeenCalledTimes(1)
  expect(register).toHaveBeenCalledWith('/service-worker.js', { scope: '/' })
  expect(Sentry.captureException).not.toHaveBeenCalled()
  expect(Sentry.captureMessage).not.toHaveBeenCalled()
  expect(toast.error).not.toHaveBeenCalled()
})

test('reports a repeated abort as a warning and shows the toast when no worker is active', async () => {
  register.mockRejectedValueOnce(abortError())
  getRegistration.mockResolvedValueOnce(undefined)

  const handled = handleRegistrationError(abortError())
  await vi.advanceTimersByTimeAsync(3000)
  await handled

  expect(register).toHaveBeenCalledTimes(1)
  expect(Sentry.captureException).not.toHaveBeenCalled()
  expect(Sentry.captureMessage).toHaveBeenCalledTimes(1)
  expect(Sentry.captureMessage).toHaveBeenCalledWith(
    expect.stringContaining('Operation has been aborted'),
    {
      level: 'warning',
      extra: { isNavigatorOnline: navigator.onLine, visibilityState: 'visible' },
    },
  )
  expect(toast.error).toHaveBeenCalledTimes(1)
})

test('skips the retry and the toast when the page is hidden and a worker is already active', async () => {
  setVisibilityState('hidden')
  getRegistration.mockResolvedValueOnce({ active: {} })

  await handleRegistrationError(abortError())

  expect(register).not.toHaveBeenCalled()
  expect(Sentry.captureException).not.toHaveBeenCalled()
  expect(Sentry.captureMessage).toHaveBeenCalledWith(expect.any(String), {
    level: 'warning',
    extra: { isNavigatorOnline: navigator.onLine, visibilityState: 'hidden' },
  })
  expect(toast.error).not.toHaveBeenCalled()
})

test('does not retry when the page is hidden during the delay', async () => {
  getRegistration.mockResolvedValueOnce(undefined)

  const handled = handleRegistrationError(abortError())
  setVisibilityState('hidden')
  await vi.advanceTimersByTimeAsync(3000)
  await handled

  expect(register).not.toHaveBeenCalled()
  expect(Sentry.captureMessage).toHaveBeenCalledTimes(1)
  expect(toast.error).toHaveBeenCalledTimes(1)
})

test('reports any other registration error as an exception and shows the toast', async () => {
  const error = new TypeError('Failed to register a ServiceWorker: bad HTTP response code (404)')

  await handleRegistrationError(error)

  expect(register).not.toHaveBeenCalled()
  expect(Sentry.captureException).toHaveBeenCalledWith(error, {
    extra: { isNavigatorOnline: navigator.onLine, visibilityState: 'visible' },
  })
  expect(Sentry.captureMessage).not.toHaveBeenCalled()
  expect(toast.error).toHaveBeenCalledTimes(1)
})
