import { Auth0Provider } from '@auth0/auth0-react'
import { MantineProvider } from '@mantine/core'
import { createBrowserRouter, RouterProvider } from 'react-router'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { StyledEngineProvider } from '@mui/material'
import * as Sentry from '@sentry/react'
import { setWorkerUrl } from 'maplibre-gl'
// Use ?worker&url, not ?url: only Vite's worker pipeline bundles the chunk the worker imports,
// and without it production maps load no data.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

import { guardDomMutationsAgainstBrowserTranslation } from './library/guardDomMutationsAgainstBrowserTranslation'
import { initSentry } from './sentry'
import { registerServiceWorker } from './registerServiceWorker'
import reportWebVitals from './reportWebVitals'
import { App } from './App'
import { OnlineStatusProvider } from './library/onlineStatusContext'
import { SyncStatusProvider } from './App/mermaidData/syncApiDataIntoOfflineStorage/SyncStatusContext'
import dexieCurrentUserInstance from './App/dexieCurrentUserInstance'
import { DexiePerUserDataInstanceProvider } from './App/dexiePerUserDataInstanceContext'
import { ClearPersistedFormDataHackProvider } from './App/ClearDirtyFormDataHackContext'
import '../i18n'

import '@mantine/core/styles.css'
import 'maplibre-gl/dist/maplibre-gl.css'
import './index.css'

// Must run before createRoot so React never calls the unguarded DOM methods.
guardDomMutationsAgainstBrowserTranslation()
initSentry()
registerServiceWorker()
setWorkerUrl(maplibreWorkerUrl)

const sentryCreateBrowserRouter = Sentry.wrapCreateBrowserRouterV7(createBrowserRouter)

// Upgrading to react router v6 because of dependabot issues and data routers (createBrowserRouter) which is necessary for many functions we use(eg: useNavigate).
// We keep the jsx routes as defined in app.js instead of having ALL routes defined here because we were not able to have conditional rendering of the loader otherwise
const router = sentryCreateBrowserRouter(
  [{ path: '*', element: <App dexieCurrentUserInstance={dexieCurrentUserInstance} /> }],
  { basename: import.meta.env.BASE_URL },
)

const container = document.getElementById('root')
const root = createRoot(container)

const onRedirectCallback = (appState) => {
  if (appState?.returnTo && appState.returnTo !== '/') {
    sessionStorage.setItem('auth0_returnTo', appState.returnTo)
  }
}

root.render(
  <React.StrictMode>
    <Auth0Provider
      domain={import.meta.env.VITE_AUTH0_DOMAIN}
      clientId={import.meta.env.VITE_AUTH0_CLIENT_ID}
      authorizationParams={{
        redirect_uri: window.location.origin,
        audience: import.meta.env.VITE_AUTH0_AUDIENCE,
        scope: 'openid profile email read:current_user update:current_user_metadata',
      }}
      useRefreshTokens={true}
      onRedirectCallback={onRedirectCallback}
      // Note that while storing tokens in local storage provides persistence
      // across page refreshes and browser tabs, it increases the risk of
      // cross-site scripting (XSS) attacks.
      // More information here: https://auth0.com/docs/libraries/auth0-single-page-app-sdk#change-storage-options
      // Recommend researching a different approach to authentication
      cacheLocation="localstorage"
    >
      <MantineProvider>
        <OnlineStatusProvider>
          <SyncStatusProvider>
            <DexiePerUserDataInstanceProvider>
              <ClearPersistedFormDataHackProvider value={router}>
                <StyledEngineProvider injectFirst>
                  <RouterProvider router={router} />
                </StyledEngineProvider>
              </ClearPersistedFormDataHackProvider>
            </DexiePerUserDataInstanceProvider>
          </SyncStatusProvider>
        </OnlineStatusProvider>
      </MantineProvider>
    </Auth0Provider>
  </React.StrictMode>,
)

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals()
