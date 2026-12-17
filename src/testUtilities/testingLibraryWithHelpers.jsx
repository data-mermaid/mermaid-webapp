import { Auth0Context } from '@auth0/auth0-react'
import { MantineProvider } from '@mantine/core'
import { RouterProvider, createMemoryRouter } from 'react-router'
import { render } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import PropTypes from 'prop-types'
import React from 'react'
import userEvent from '@testing-library/user-event'

import theme from '../theme'
import { OnlineStatusProvider } from '../library/onlineStatusContext'
import { DatabaseSwitchboardInstanceProvider } from '../App/mermaidData/databaseSwitchboard/DatabaseSwitchboardContext'
import {
  getMockOnlineDatabaseSwitchboardInstance,
  getMockOfflineDatabaseSwitchboardInstance,
} from './mockOnlineDatabaseSwitchboardInstance'
import { SyncStatusProvider } from '../App/mermaidData/syncApiDataIntoOfflineStorage/SyncStatusContext'
import { getFakeAccessToken } from './getFakeAccessToken'
import { CurrentUserProvider } from '../App/CurrentUserContext'
import { CurrentProjectProvider } from '../App/CurrentProjectContext'
import { HttpResponseErrorHandlerProvider } from '../App/HttpResponseErrorHandlerContext'
import { getMockDexieInstancesAllSuccess } from './mockDexie'
import { DexiePerUserDataInstanceProvider } from '../App/dexiePerUserDataInstanceContext'
import { BellNotificationProvider } from '../App/BellNotificationContext'
import mockMermaidData from './mockMermaidData'
import { ClearPersistedFormDataHackProvider } from '../App/ClearDirtyFormDataHackContext'

const fakeCurrentUser = {
  id: 'fake-id',
  first_name: 'FakeFirstName',
  last_name: 'FakeLastNameOffline',
  full_name: 'FakeFirstNameOffline FakeLastNameOffline',
  projects: [{ id: 'fake-project-id', name: 'FakeProjectName', role: 90 }],
  collect_state: {},
}

const AuthenticatedProviders = ({
  children,
  isSyncInProgressOverride = false,
  currentUserOverride = null,
  saveUserProfileOverride = () => Promise.resolve(),
  refreshCurrentUserOverride = () => Promise.resolve(),
}) => (
  <Auth0Context.Provider
    value={{
      isAuthenticated: true,
      user: { name: 'Fake Auth0 User' },
      logout: () => {},
      getAccessTokenSilently: () => Promise.resolve('fake-token'),
    }}
  >
    <MantineProvider>
      <ThemeProvider theme={theme}>
        <SyncStatusProvider value={isSyncInProgressOverride ? { isSyncInProgress: false } : {}}>
          <CurrentUserProvider
            value={{
              currentUser: currentUserOverride ?? fakeCurrentUser,
              saveUserProfile: saveUserProfileOverride,
              refreshCurrentUser: refreshCurrentUserOverride,
            }}
          >
            <CurrentProjectProvider>
              <HttpResponseErrorHandlerProvider value={() => {}}>
                <BellNotificationProvider
                  value={{
                    notifications: mockMermaidData.notifications,
                    deleteNotification: () => {},
                  }}
                >
                  {children}
                </BellNotificationProvider>
              </HttpResponseErrorHandlerProvider>
            </CurrentProjectProvider>
          </CurrentUserProvider>
        </SyncStatusProvider>
      </ThemeProvider>
    </MantineProvider>
  </Auth0Context.Provider>
)

const UnauthenticatedProviders = ({ children }) => (
  <Auth0Context.Provider
    value={{
      isAuthenticated: false,
      loginWithRedirect: () => {},
      getAccessTokenSilently: getFakeAccessToken,
    }}
  >
    <MantineProvider>
      <ThemeProvider theme={theme}>
        <SyncStatusProvider>
          <CurrentUserProvider value={undefined}>
            <CurrentProjectProvider>
              <HttpResponseErrorHandlerProvider value={() => {}}>
                <BellNotificationProvider value={undefined}>{children}</BellNotificationProvider>
              </HttpResponseErrorHandlerProvider>
            </CurrentProjectProvider>
          </CurrentUserProvider>
        </SyncStatusProvider>
      </ThemeProvider>
    </MantineProvider>
  </Auth0Context.Provider>
)

AuthenticatedProviders.propTypes = {
  children: PropTypes.node.isRequired,
  isSyncInProgressOverride: PropTypes.bool,
  currentUserOverride: PropTypes.object,
  saveUserProfileOverride: PropTypes.func,
  refreshCurrentUserOverride: PropTypes.func,
}

UnauthenticatedProviders.propTypes = {
  children: PropTypes.node.isRequired,
}

export const renderAuthenticated = (
  ui,
  { renderOptions, initialEntries, dexiePerUserDataInstance, isSyncInProgressOverride } = {},
) => {
  const { dexiePerUserDataInstance: defaultDexieUserDataDatabaseInstance } =
    getMockDexieInstancesAllSuccess()
  const dexieUserDataDatabaseInstanceToUse =
    dexiePerUserDataInstance ?? defaultDexieUserDataDatabaseInstance

  const router = createMemoryRouter([{ path: '*', element: ui }], {
    initialEntries,
  })
  const wrapper = ({ children }) => {
    return (
      <AuthenticatedProviders isSyncInProgressOverride={isSyncInProgressOverride}>
        <DatabaseSwitchboardInstanceProvider
          value={getMockOnlineDatabaseSwitchboardInstance({
            dexiePerUserDataInstance,
          })}
        >
          <OnlineStatusProvider>
            <DexiePerUserDataInstanceProvider
              value={{ dexiePerUserDataInstance: dexieUserDataDatabaseInstanceToUse }}
            >
              <ClearPersistedFormDataHackProvider value={router}>
                {/* useTransitions={false}: disables React.startTransition wrapping so router
                    state updates are synchronous, preventing act() warnings and async test failures
                    in jsdom. Without this, deferred updates cause tests to assert before state settles.
                    See: reactrouter.com/explanation/react-transitions (introduced in v7.10.0) */}
                <RouterProvider router={router} useTransitions={false}>
                  {children}
                </RouterProvider>
              </ClearPersistedFormDataHackProvider>
            </DexiePerUserDataInstanceProvider>
          </OnlineStatusProvider>
        </DatabaseSwitchboardInstanceProvider>
      </AuthenticatedProviders>
    )
  }

  return {
    render: render(ui, {
      wrapper,
      ...renderOptions,
    }),
    user: userEvent.setup(),
  }
}

export const renderAuthenticatedOnline = (
  ui,
  {
    renderOptions,
    initialEntries,
    dexiePerUserDataInstance,
    isSyncInProgressOverride,
    currentUserOverride,
    saveUserProfileOverride,
    refreshCurrentUserOverride,
  } = {},
) => {
  const { dexiePerUserDataInstance: defaultDexieUserDataDatabaseInstance } =
    getMockDexieInstancesAllSuccess()
  const dexieUserDataDatabaseInstanceToUse =
    dexiePerUserDataInstance ?? defaultDexieUserDataDatabaseInstance

  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: ui,
      },
    ],
    {
      initialEntries,
    },
  )
  const wrapper = ({ children }) => {
    return (
      <AuthenticatedProviders
        isSyncInProgressOverride={isSyncInProgressOverride}
        currentUserOverride={currentUserOverride}
        saveUserProfileOverride={saveUserProfileOverride}
        refreshCurrentUserOverride={refreshCurrentUserOverride}
      >
        <DatabaseSwitchboardInstanceProvider
          value={getMockOnlineDatabaseSwitchboardInstance({
            dexiePerUserDataInstance,
          })}
        >
          <OnlineStatusProvider value={{ isAppOnline: true }}>
            <DexiePerUserDataInstanceProvider
              value={{ dexiePerUserDataInstance: dexieUserDataDatabaseInstanceToUse }}
            >
              <ClearPersistedFormDataHackProvider value={router}>
                <RouterProvider router={router} useTransitions={false}>
                  {children}
                </RouterProvider>
              </ClearPersistedFormDataHackProvider>
            </DexiePerUserDataInstanceProvider>
          </OnlineStatusProvider>
        </DatabaseSwitchboardInstanceProvider>
      </AuthenticatedProviders>
    )
  }

  return {
    render: render(ui, {
      wrapper,
      ...renderOptions,
    }),
    user: userEvent.setup(),
  }
}

export const renderUnauthenticatedOnline = (
  ui,
  { renderOptions, initialEntries, dexiePerUserDataInstance } = {},
) => {
  const { dexiePerUserDataInstance: defaultDexieUserDataDatabaseInstance } =
    getMockDexieInstancesAllSuccess()
  const dexieUserDataDatabaseInstanceToUse =
    dexiePerUserDataInstance ?? defaultDexieUserDataDatabaseInstance

  const router = createMemoryRouter([{ path: '*', element: ui }], {
    initialEntries,
  })
  const wrapper = ({ children }) => {
    return (
      <UnauthenticatedProviders>
        <OnlineStatusProvider value={{ isAppOnline: true }}>
          <DexiePerUserDataInstanceProvider
            value={{ dexiePerUserDataInstance: dexieUserDataDatabaseInstanceToUse }}
          >
            <ClearPersistedFormDataHackProvider value={router}>
              <RouterProvider router={router} useTransitions={false}>
                {children}
              </RouterProvider>
            </ClearPersistedFormDataHackProvider>
          </DexiePerUserDataInstanceProvider>
        </OnlineStatusProvider>
      </UnauthenticatedProviders>
    )
  }

  return {
    render: render(ui, {
      wrapper,
      ...renderOptions,
    }),
    user: userEvent.setup(),
  }
}

export const renderAuthenticatedOffline = (
  ui,
  {
    renderOptions,
    initialEntries,
    dexiePerUserDataInstance,
    isSyncInProgressOverride,
    currentUserOverride,
  } = {},
) => {
  const { dexiePerUserDataInstance: defaultDexieUserDataDatabaseInstance } =
    getMockDexieInstancesAllSuccess()
  const dexieUserDataDatabaseInstanceToUse =
    dexiePerUserDataInstance ?? defaultDexieUserDataDatabaseInstance

  const router = createMemoryRouter([{ path: '*', element: ui }], {
    initialEntries,
  })

  const wrapper = ({ children }) => {
    return (
      <AuthenticatedProviders
        isSyncInProgressOverride={isSyncInProgressOverride}
        currentUserOverride={currentUserOverride}
      >
        <DatabaseSwitchboardInstanceProvider
          value={getMockOfflineDatabaseSwitchboardInstance({
            dexiePerUserDataInstance,
          })}
        >
          <OnlineStatusProvider value={{ isAppOnline: false }}>
            <DexiePerUserDataInstanceProvider
              value={{ dexiePerUserDataInstance: dexieUserDataDatabaseInstanceToUse }}
            >
              <ClearPersistedFormDataHackProvider value={router}>
                <RouterProvider router={router} useTransitions={false}>
                  {children}
                </RouterProvider>
              </ClearPersistedFormDataHackProvider>
            </DexiePerUserDataInstanceProvider>
          </OnlineStatusProvider>
        </DatabaseSwitchboardInstanceProvider>
      </AuthenticatedProviders>
    )
  }

  return {
    render: render(ui, {
      wrapper,
      ...renderOptions,
    }),
    user: userEvent.setup(),
  }
}

export const renderUnauthenticatedOffline = (
  ui,
  { renderOptions, initialEntries, dexiePerUserDataInstance } = {},
) => {
  const { dexiePerUserDataInstance: defaultDexieUserDataDatabaseInstance } =
    getMockDexieInstancesAllSuccess()
  const dexieUserDataDatabaseInstanceToUse =
    dexiePerUserDataInstance ?? defaultDexieUserDataDatabaseInstance

  const router = createMemoryRouter([{ path: '*', element: ui }], {
    initialEntries,
  })

  const wrapper = ({ children }) => {
    return (
      <UnauthenticatedProviders>
        <OnlineStatusProvider value={{ isAppOnline: false }}>
          <DexiePerUserDataInstanceProvider
            value={{ dexiePerUserDataInstance: dexieUserDataDatabaseInstanceToUse }}
          >
            <ClearPersistedFormDataHackProvider value={router}>
              <RouterProvider router={router} useTransitions={false}>
                {children}
              </RouterProvider>
            </ClearPersistedFormDataHackProvider>
          </DexiePerUserDataInstanceProvider>
        </OnlineStatusProvider>
      </UnauthenticatedProviders>
    )
  }

  return {
    render: render(ui, {
      wrapper,
      ...renderOptions,
    }),
    user: userEvent.setup(),
  }
}

const renderOverride = () => {
  throw new Error(
    'Please use renderAuthenticatedOnline, renderUnauthenticatedOnline, renderAuthenticatedOffline, or renderUnauthenticatedOffline instead of render.',
  )
}

export { default as mockMermaidApiAllSuccessful } from './mockMermaidApiAllSuccessful'
// eslint-disable-next-line import/export
export * from '@testing-library/react'
// eslint-disable-next-line import/export
export { waitFor, waitForElementToBeRemoved } from '@testing-library/react' // helps with auto imports
export {
  // eslint-disable-next-line import/export
  renderOverride as render,
}
