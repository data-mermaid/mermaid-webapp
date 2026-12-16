import { expect, test, vi } from 'vitest'
import '@testing-library/jest-dom'
import React from 'react'
import { mockT } from '../../../../testUtilities/mockT'

import {
  screen,
  renderAuthenticatedOnline,
  within,
  renderAuthenticated,
  waitFor,
} from '../../../../testUtilities/testingLibraryWithHelpers'
import App from '../../../App'
import { getMockDexieInstancesAllSuccess } from '../../../../testUtilities/mockDexie'

test('Unsaved NEW fishbelt form edits clear when the user navigates away and back', async () => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  const { user } = renderAuthenticatedOnline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: ['/projects/5/collecting/fishbelt/'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  const form = await screen.findByRole('form')

  expect(within(form).getByTestId('depth-input')).not.toHaveValue()

  // enter a depth
  await user.type(within(form).getByTestId('depth-input'), '45')

  expect(within(form).getByTestId('depth-input')).toHaveValue('45')

  // nav away (confirm the unsaved changes prompt)
  vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
  const sideNav = await screen.findByTestId('content-page-side-nav')

  await user.click(within(sideNav).getByRole('link', { name: /collecting/i }))
  // nav back
  await user.click(await screen.findByTestId('add-sample-unit-button'))
  const sampleUnitNav = await screen.findByTestId('new-sample-unit-nav')

  await user.click(within(sampleUnitNav).getByTestId('fishbelt-link'))

  const formAfterNav = await screen.findByRole('form')

  await waitFor(() => expect(within(formAfterNav).getByTestId('depth-input')).not.toHaveValue())
})

test('Unsaved EDIT fishbelt form edits clear when the user navigates away and back', async () => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  const { user } = renderAuthenticatedOnline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: ['/projects/5/collecting/fishbelt/2'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  const form = await screen.findByRole('form')

  // initial unedited depth value
  expect(within(form).getByTestId('depth-input')).toHaveValue('10')

  // enter a depth
  const depthInput = await within(form).findByTestId('depth-input')

  await user.clear(depthInput)
  await user.type(depthInput, '45')

  expect(await within(form).findByTestId('depth-input')).toHaveValue('45')

  // nav away (confirm the unsaved changes prompt)
  vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
  const sideNav = screen.getByTestId('content-page-side-nav')

  await user.click(within(sideNav).getByRole('link', { name: /collecting/i }))

  // nav back
  const table = await screen.findByRole('table')

  await user.click(
    within(table).getAllByRole('link', {
      name: 'protocol_titles.fishbelt',
    })[0],
  )
  expect(mockT).toHaveBeenCalledWith('protocol_titles.fishbelt')

  const formAfterNav = await screen.findByRole('form')

  // initial unedited depth value
  await waitFor(() => expect(within(formAfterNav).getByTestId('depth-input')).toHaveValue('20'))
})

test('Cancelling the unsaved changes prompt keeps the user on the fishbelt form with their edits', async () => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  const { user } = renderAuthenticatedOnline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: ['/projects/5/collecting/fishbelt/2'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  const form = await screen.findByRole('form')
  const depthInput = await within(form).findByTestId('depth-input')

  await user.clear(depthInput)
  await user.type(depthInput, '45')

  // try to nav away, then cancel the unsaved changes prompt
  const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)
  const sideNav = screen.getByTestId('content-page-side-nav')

  await user.click(within(sideNav).getByRole('link', { name: /collecting/i }))

  await waitFor(() => expect(confirmSpy).toHaveBeenCalledTimes(1))
  expect(within(screen.getByRole('form')).getByTestId('depth-input')).toHaveValue('45')
})

test('Unsaved NEW fishbelt form edits persist through change in online/offline status', async () => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  const { user } = renderAuthenticated(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: ['/projects/5/collecting/fishbelt/'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  const form = await screen.findByRole('form')

  expect(within(form).getByTestId('depth-input')).not.toHaveValue()

  // enter a depth
  const depthInput = await within(form).findByTestId('depth-input')

  await user.clear(depthInput)
  await user.type(depthInput, '45')

  expect(await within(form).findByTestId('depth-input')).toHaveValue('45')
  expect(screen.getByTestId('save-button')).toBeEnabled()

  await user.click(screen.getByTestId('offline-toggle-switch-label'))

  expect(await within(form).findByTestId('depth-input')).toHaveValue('45')
  expect(await screen.findByTestId('save-button')).toBeEnabled()
})

test('Unsaved EDIT fishbelt form edits persist through change in online/offline status', async () => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  const { user } = renderAuthenticated(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: ['/projects/5/collecting/fishbelt/2'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  const form = await screen.findByRole('form')

  // initial unedited depth value
  expect(within(form).getByTestId('depth-input')).toHaveValue('10')

  // enter a depth
  const depthInput = await within(form).findByTestId('depth-input')

  await user.clear(depthInput)
  await user.type(depthInput, '45')

  expect(await within(form).findByTestId('depth-input')).toHaveValue('45')
  expect(screen.getByTestId('save-button')).toBeEnabled()

  await user.click(screen.getByTestId('offline-toggle-switch-label'))

  expect(await within(form).findByTestId('depth-input')).toHaveValue('45')
  expect(await screen.findByTestId('save-button')).toBeEnabled()
})
