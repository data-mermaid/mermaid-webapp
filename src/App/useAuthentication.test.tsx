import { beforeEach, describe, expect, test, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { MissingRefreshTokenError, useAuth0 } from '@auth0/auth0-react'
import * as Sentry from '@sentry/react'
import { toast } from 'react-toastify'

import useAuthentication from './useAuthentication'
import { useOnlineStatus } from '../library/onlineStatusContext'
import { mockDocumentCookie } from '../testUtilities/mockDocumentCookie'

vi.mock('@auth0/auth0-react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@auth0/auth0-react')>()),
  useAuth0: vi.fn(),
}))
vi.mock('@sentry/react', () => ({
  addBreadcrumb: vi.fn(),
  captureException: vi.fn(),
  setUser: vi.fn(),
}))
vi.mock('react-toastify', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-toastify')>()),
  toast: { error: vi.fn() },
}))
vi.mock('react-router', () => ({ useNavigate: () => vi.fn() }))
vi.mock('../library/onlineStatusContext', () => ({ useOnlineStatus: vi.fn() }))

const dexieCurrentUserInstance = { currentUser: { delete: () => Promise.resolve() } }

const renderUseAuthentication = ({
  tokenError,
  isAppOnline = true,
}: {
  tokenError: unknown
  isAppOnline?: boolean
}) => {
  const loginWithRedirect = vi.fn()

  vi.mocked(useOnlineStatus).mockReturnValue({ isAppOnline })
  vi.mocked(useAuth0).mockReturnValue({
    isAuthenticated: true,
    isLoading: false,
    loginWithRedirect,
    logout: vi.fn(),
    getAccessTokenSilently: vi.fn().mockRejectedValue(tokenError),
    user: { sub: 'auth0|fake-user' },
  } as unknown as ReturnType<typeof useAuth0>)

  renderHook(() => useAuthentication({ dexieCurrentUserInstance }))

  return { loginWithRedirect }
}

describe('useAuthentication access token errors', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    window.history.pushState({}, '', '/projects?tab=sites')
    localStorage.setItem('hasAuth0Authenticated', 'true')
    // Without the Auth0 cookie the hook treats the user as logged out from the dashboard and
    // redirects to login on its own, which would hide what these tests check.
    mockDocumentCookie(
      `_legacy_auth0.${import.meta.env.VITE_AUTH0_CLIENT_ID}.is.authenticated=true; auth0.${import.meta.env.VITE_AUTH0_CLIENT_ID}.is.authenticated=true;`,
    )
  })

  test('A rejected refresh token sends the user to log in without reporting an error', async () => {
    const { loginWithRedirect } = renderUseAuthentication({
      tokenError: {
        error: 'invalid_grant',
        error_description: 'Unknown or invalid refresh token.',
      },
    })

    await waitFor(() =>
      expect(loginWithRedirect).toHaveBeenCalledWith({
        appState: { returnTo: '/projects?tab=sites' },
      }),
    )
    expect(localStorage.getItem('hasAuth0Authenticated')).toBeNull()
    expect(Sentry.addBreadcrumb).toHaveBeenCalled()
    expect(Sentry.captureException).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
  })

  test.each([
    ['missing_refresh_token', { error: 'missing_refresh_token' }],
    ['login_required', { error: 'login_required' }],
    ['MissingRefreshTokenError', new MissingRefreshTokenError('audience', 'openid')],
  ])('%s sends the user to log in without reporting an error', async (_name, tokenError) => {
    const { loginWithRedirect } = renderUseAuthentication({ tokenError })

    await waitFor(() => expect(loginWithRedirect).toHaveBeenCalled())
    expect(Sentry.captureException).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
  })

  test('Any other token error is reported and shown without sending the user to log in', async () => {
    const tokenError = new Error('Something unexpected')
    const { loginWithRedirect } = renderUseAuthentication({ tokenError })

    await waitFor(() => expect(Sentry.captureException).toHaveBeenCalledWith(tokenError))
    expect(toast.error).toHaveBeenCalled()
    expect(loginWithRedirect).not.toHaveBeenCalled()
  })

  test('A rejected refresh token while offline does nothing', async () => {
    const { loginWithRedirect } = renderUseAuthentication({
      tokenError: { error: 'invalid_grant' },
      isAppOnline: false,
    })

    await waitFor(() => expect(console.error).toHaveBeenCalled())
    expect(loginWithRedirect).not.toHaveBeenCalled()
    expect(Sentry.captureException).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
  })
})
