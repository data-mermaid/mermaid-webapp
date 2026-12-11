import { useAuth0 } from '@auth0/auth0-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import * as Sentry from '@sentry/react'
import { getToastArguments } from '../library/getToastArguments'
import { useOnlineStatus } from '../library/onlineStatusContext'
import pullRequestRedirectAuth0Hack from '../deployUtilities/pullRequestRedirectAuth0Hack'

interface DexieCurrentUserInstance {
  currentUser: {
    delete: (key: string) => Promise<void>
  }
}

interface UseAuthenticationParams {
  dexieCurrentUserInstance: DexieCurrentUserInstance
}

interface UseAuthenticationReturn {
  isMermaidAuthenticated: boolean
  logoutMermaid: () => void
  loginMermaid: () => void
  emailNotVerified: boolean
  getAccessToken: () => Promise<string>
}

// auth0-spa-js throws this when another getTokenSilently call has held its token lock for
// more than 5s, e.g. when a tab wakes from sleep and several token requests start at once.
// It is short-lived contention, not a failed refresh.
const isTokenLockTimeoutError = (error: unknown): boolean => {
  const auth0Error = error as { error?: string; message?: string } | null | undefined

  return auth0Error?.error === 'timeout' || auth0Error?.message === 'Timeout'
}

const useAuthentication = ({
  dexieCurrentUserInstance,
}: UseAuthenticationParams): UseAuthenticationReturn => {
  const { isAppOnline } = useOnlineStatus()
  const [isMermaidAuthenticated, setIsMermaidAuthenticated] = useState(false)
  const [emailNotVerified, setEmailNotVerified] = useState(false)
  const navigate = useNavigate()
  const { t } = useTranslation()
  const authenticationFailedText = t('api_errors.app_not_authenticated_or_ready')

  const setAuthenticatedStates = useCallback(() => {
    localStorage.setItem('hasAuth0Authenticated', 'true')
    setIsMermaidAuthenticated(true)
  }, [])

  const setUnauthenticatedStates = useCallback(() => {
    localStorage.removeItem('hasAuth0Authenticated')
    setIsMermaidAuthenticated(false)
    Sentry.setUser(null)
  }, [])

  const handleAccessTokenError = useCallback(
    (error: unknown) => {
      console.error('Unable to get access token from Auth0', error)

      // Offline is a supported state. The app runs from the session already stored, so a
      // refresh that fails without a connection is expected and needs no message.
      if (!isAppOnline) {
        return
      }

      if (isTokenLockTimeoutError(error)) {
        // Only reached once a retry has also timed out. This is transient (typically a stalled
        // request on a flaky reconnect) and the next token request usually succeeds, so no toast
        // is shown. Reported as a warning so a rising rate (slow Auth0 responses) can still be
        // watched without counting as a failed refresh.
        Sentry.captureException(error, { level: 'warning' })

        return
      }

      // Nothing else reports a failed refresh, and whether the Auth0 tenant is issuing
      // refresh tokens correctly can only be judged from the rate of these events.
      Sentry.captureException(error)
      toast.error(...getToastArguments(authenticationFailedText))
    },
    [isAppOnline, authenticationFailedText],
  )

  const handlePostLoginRedirect = useCallback(() => {
    const validateReturnPath = (path: string | null): boolean => {
      if (!path) {
        return false
      }

      return path.startsWith('/') && !path.startsWith('//')
    }

    const safeSessionStorageOperation = <T>(operation: () => T): T => operation()

    const returnToPath = safeSessionStorageOperation(() => sessionStorage.getItem('auth0_returnTo'))

    if (returnToPath && returnToPath !== '/' && validateReturnPath(returnToPath)) {
      navigate(returnToPath, { replace: true })
    }

    safeSessionStorageOperation(() => sessionStorage.removeItem('auth0_returnTo'))
  }, [navigate])

  const {
    isAuthenticated: isAuth0Authenticated,
    loginWithRedirect: auth0LoginWithRedirect,
    isLoading: isAuth0Loading,
    logout: auth0Logout,
    getAccessTokenSilently: getAuth0AccessTokenSilently,
    user: auth0User,
  } = useAuth0()

  const inFlightTokenRequestRef = useRef<Promise<string> | null>(null)

  const getAccessTokenRetryingLockTimeout = useCallback(() => {
    // The silent authentication and initialization effects both run when isAppOnline turns
    // true. Sharing one in-flight request stops them contending for the auth0-spa-js token lock,
    // which is what makes the second call time out on a slow reconnect.
    if (inFlightTokenRequestRef.current) {
      return inFlightTokenRequestRef.current
    }

    const request = (async () => {
      try {
        return await getAuth0AccessTokenSilently()
      } catch (error) {
        if (!isTokenLockTimeoutError(error)) {
          throw error
        }

        // The call holding the lock has usually finished by now, so one retry is enough.
        return getAuth0AccessTokenSilently()
      }
    })()

    inFlightTokenRequestRef.current = request

    const clearInFlightRequest = () => {
      if (inFlightTokenRequestRef.current === request) {
        inFlightTokenRequestRef.current = null
      }
    }

    request.then(clearInFlightRequest, clearInFlightRequest)

    return request
  }, [getAuth0AccessTokenSilently])

  const _sentryUserContext = useEffect(() => {
    // Without this every Sentry issue reports zero users, so there is no way to tell one stuck
    // browser apart from a fault hitting everyone. The Auth0 subject id is opaque: no email or
    // name is sent.
    //
    // Keyed on the subject id rather than on isAuth0Authenticated, because an offline user is
    // still logged in as far as this app is concerned. Clearing whenever Auth0 reports
    // unauthenticated would drop identity from the offline reports that are hardest to triage.
    // setUnauthenticatedStates clears it when the user actually logs out.
    if (auth0User?.sub) {
      Sentry.setUser({ id: auth0User.sub })
    }
  }, [auth0User?.sub])

  const _silentAuthentication = useEffect(() => {
    const silentAuth = async () => {
      await getAccessTokenRetryingLockTimeout()
      setAuthenticatedStates()
    }

    if (isAuth0Authenticated && isAppOnline && !isAuth0Loading) {
      silentAuth().catch(handleAccessTokenError)
    }
  }, [
    isAuth0Authenticated,
    getAccessTokenRetryingLockTimeout,
    isAppOnline,
    isAuth0Loading,
    setAuthenticatedStates,
    handleAccessTokenError,
  ])

  const _initializeAuthentication = useEffect(() => {
    let isMounted = true
    const auth0CookieName =
      ' ' + `auth0.${import.meta.env.VITE_AUTH0_CLIENT_ID}.is.authenticated=true`

    const auth0CookieExists = document?.cookie?.split(';').includes(auth0CookieName)

    const isOffline = !isAppOnline
    const hasPreviouslyAuthenticated = localStorage.getItem('hasAuth0Authenticated') === 'true'
    const isUserOnlineAndLoggedOut = !isAuth0Authenticated && !isAuth0Loading && isAppOnline
    const isUserOnlineAndLoggedIn = isAuth0Authenticated && !isAuth0Loading && auth0CookieExists

    const isUserOfflineAndLoggedIn = hasPreviouslyAuthenticated && isOffline
    const didUserLogoutFromDashboard = !isAuth0Loading && isAppOnline && !auth0CookieExists

    if (isUserOnlineAndLoggedOut || didUserLogoutFromDashboard) {
      pullRequestRedirectAuth0Hack()
      setUnauthenticatedStates()

      const urlParams = new URLSearchParams(window.location.search)
      const error = urlParams.get('error')
      if (error && error === 'access_denied') {
        const errorDescription = urlParams.get('error_description')
        if (errorDescription && errorDescription === 'email_not_verified') {
          // Do NOT redirect to Auth0's /login page directly here. That bypasses the
          // OAuth PKCE flow (no redirect_uri/state/code_challenge/nonce), which leaves
          // Auth0 with no valid transaction to complete and produces the
          // "Oops! something went wrong" error page on /login/callback.
          // Instead surface a dedicated screen and let loginMermaid start a proper flow.
          setEmailNotVerified(true)
        }
      } else {
        const { pathname, search } = window.location

        const returnTo = `${pathname}${search}`
        const isValidReturnPath = pathname.startsWith('/') && !pathname.startsWith('//')

        auth0LoginWithRedirect({
          appState: {
            returnTo: isValidReturnPath ? returnTo : '/',
          },
        })
      }
    }

    if (isUserOnlineAndLoggedIn) {
      // this is where logged in state gets set after successful login. (because of redirect)
      getAccessTokenRetryingLockTimeout()
        .then(() => {
          if (isMounted) {
            setAuthenticatedStates()
            handlePostLoginRedirect()
          }
        })
        .catch(handleAccessTokenError)
    }
    if (isUserOfflineAndLoggedIn) {
      setIsMermaidAuthenticated(true)
    }

    return () => {
      isMounted = false
    }
  }, [
    auth0LoginWithRedirect,
    getAccessTokenRetryingLockTimeout,
    setAuthenticatedStates,
    setUnauthenticatedStates,
    isAuth0Authenticated,
    isAuth0Loading,
    isAppOnline,
    handlePostLoginRedirect,
    handleAccessTokenError,
  ])

  const loginMermaid = useCallback(() => {
    setEmailNotVerified(false)

    const { pathname, search } = window.location
    const isValidReturnPath = pathname.startsWith('/') && !pathname.startsWith('//')

    // Route through the SDK so the full OAuth PKCE flow is initialized
    // (redirect_uri, state, code_challenge, nonce).
    auth0LoginWithRedirect({
      appState: {
        returnTo: isValidReturnPath ? `${pathname}${search}` : '/',
      },
    })
  }, [auth0LoginWithRedirect])

  const logoutMermaid = useCallback(() => {
    if (isAppOnline) {
      sessionStorage.removeItem('auth0_returnTo')

      // this isnt necessary to make logout to work, but is here to make sure users.
      // cant see profile data from the last logged in user if they go searching in dev tools.
      // databaseSwitcboard isnt used because that would create circular dependencies (it depends on the output of this hook)
      dexieCurrentUserInstance.currentUser.delete('enforceOnlyOneRecordEverStoredAndOverwritten')
      auth0Logout({ logoutParams: { returnTo: window.location.origin } })
      setUnauthenticatedStates()
    }
  }, [auth0Logout, setUnauthenticatedStates, dexieCurrentUserInstance.currentUser, isAppOnline])

  return {
    isMermaidAuthenticated,
    logoutMermaid,
    loginMermaid,
    emailNotVerified,
    getAccessToken: getAuth0AccessTokenSilently,
  }
}

export default useAuthentication
