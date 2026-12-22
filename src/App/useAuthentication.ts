import { MissingRefreshTokenError, useAuth0 } from '@auth0/auth0-react'
import { useCallback, useEffect, useState } from 'react'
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

// Auth0 error codes meaning the stored session cannot be refreshed and the user has to log in
// again. invalid_grant is what /oauth/token returns for a revoked, expired or reused refresh
// token ("Unknown or invalid refresh token.").
const AUTH0_RELOGIN_ERROR_CODES = ['invalid_grant', 'missing_refresh_token', 'login_required']

const getAuth0ErrorCode = (error: unknown): string | undefined => {
  const code = (error as { error?: unknown } | null | undefined)?.error

  return typeof code === 'string' ? code : undefined
}

const isAuth0ReloginError = (error: unknown): boolean => {
  if (error instanceof MissingRefreshTokenError) {
    return true
  }

  const code = getAuth0ErrorCode(error)

  return code !== undefined && AUTH0_RELOGIN_ERROR_CODES.includes(code)
}

// The current page, to come back to after logging in. Anything that is not a same-origin path
// falls back to the home page.
const getCurrentReturnTo = (): string => {
  const { pathname, search } = window.location
  const isValidReturnPath = pathname.startsWith('/') && !pathname.startsWith('//')

  return isValidReturnPath ? `${pathname}${search}` : '/'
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

  const {
    isAuthenticated: isAuth0Authenticated,
    loginWithRedirect: auth0LoginWithRedirect,
    isLoading: isAuth0Loading,
    logout: auth0Logout,
    getAccessTokenSilently: getAuth0AccessTokenSilently,
    user: auth0User,
  } = useAuth0()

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

      // The stored session can no longer be refreshed (revoked, expired or reused refresh
      // token). Logging in again is the expected recovery, so clear the stale session and
      // start a fresh login that returns the user to this page. Only a breadcrumb is left:
      // these are not app faults, so they are kept out of the Sentry error rate.
      if (isAuth0ReloginError(error)) {
        Sentry.addBreadcrumb({
          category: 'auth',
          level: 'info',
          message: 'Auth0 session can no longer be refreshed, redirecting to login',
          data: { error: getAuth0ErrorCode(error) },
        })
        setUnauthenticatedStates()
        auth0LoginWithRedirect({ appState: { returnTo: getCurrentReturnTo() } })

        return
      }

      // Nothing else reports an unexpected token failure, so report it and tell the user.
      Sentry.captureException(error)
      toast.error(...getToastArguments(authenticationFailedText))
    },
    [isAppOnline, authenticationFailedText, setUnauthenticatedStates, auth0LoginWithRedirect],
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
      await getAuth0AccessTokenSilently()
      setAuthenticatedStates()
    }

    if (isAuth0Authenticated && isAppOnline && !isAuth0Loading) {
      silentAuth().catch(handleAccessTokenError)
    }
  }, [
    isAuth0Authenticated,
    getAuth0AccessTokenSilently,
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
        auth0LoginWithRedirect({
          appState: {
            returnTo: getCurrentReturnTo(),
          },
        })
      }
    }

    if (isUserOnlineAndLoggedIn) {
      // this is where logged in state gets set after successful login. (because of redirect)
      getAuth0AccessTokenSilently()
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
    getAuth0AccessTokenSilently,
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

    // Route through the SDK so the full OAuth PKCE flow is initialized
    // (redirect_uri, state, code_challenge, nonce).
    auth0LoginWithRedirect({
      appState: {
        returnTo: getCurrentReturnTo(),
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
