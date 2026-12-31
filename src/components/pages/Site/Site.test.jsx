import { expect, test } from 'vitest'
import '@testing-library/jest-dom'
import { Route, Routes } from 'react-router'
import React from 'react'
import userEvent from '@testing-library/user-event'

import { initiallyHydrateOfflineStorageWithMockData } from '../../../testUtilities/initiallyHydrateOfflineStorageWithMockData'
import { getMockDexieInstancesAllSuccess } from '../../../testUtilities/mockDexie'
import {
  fireEvent,
  renderAuthenticatedOnline,
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from '../../../testUtilities/testingLibraryWithHelpers'
import Site from './Site'

test('Edit Site page - Save button initially disabled, then enabled when form dirty', async () => {
  const { dexiePerUserDataInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  const { user } = renderAuthenticatedOnline(
    <Routes>
      <Route path="/projects/:projectId/sites/:siteId" element={<Site isNewSite={false} />} />
    </Routes>,
    {
      initialEntries: ['/projects/5/sites/1'],
      dexiePerUserDataInstance,
      isSyncInProgressOverride: true,
    },
  )

  const saveButton = await screen.findByTestId('save-button-site-form')
  expect(saveButton).toBeDisabled()

  const siteNameInput = await screen.findByTestId('name-input')

  // Wait for formik to initialize with fetched data before interacting
  await waitFor(() => expect(siteNameInput).toHaveValue('Site A'))

  await user.type(siteNameInput, 'updated name')

  expect(saveButton).toBeEnabled()
})

test('Edit Site page - Save button disabled and "Required" error valudation message displayed when site name is empty', async () => {
  const { dexiePerUserDataInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  const { user } = renderAuthenticatedOnline(
    <Routes>
      <Route path="/projects/:projectId/sites/:siteId" element={<Site isNewSite={false} />} />
    </Routes>,
    {
      initialEntries: ['/projects/5/sites/1'],
      dexiePerUserDataInstance,
      isSyncInProgressOverride: true,
    },
  )

  const siteNameInput = await screen.findByTestId('name-input')
  const countryInput = await screen.findByTestId('country-input')

  // Wait for formik to initialize with fetched data before interacting
  await waitFor(() => expect(siteNameInput).toHaveValue('Site A'))

  await user.clear(siteNameInput)
  await user.click(countryInput)

  await screen.findByTestId('name-validation')

  expect(await screen.findByTestId('save-button-site-form')).toBeDisabled()
})

test('Edit Site page - clear latitude or longitude inputs shows inline error validation message "This field is required"', async () => {
  const { dexiePerUserDataInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  const { user } = renderAuthenticatedOnline(
    <Routes>
      <Route path="/projects/:projectId/sites/:siteId" element={<Site isNewSite={false} />} />
    </Routes>,
    {
      initialEntries: ['/projects/5/sites/1'],
      dexiePerUserDataInstance,
      isSyncInProgressOverride: true,
    },
  )

  await waitForElementToBeRemoved(() => screen.queryByTestId('loading-indicator'))

  // Clear latitude input field => "Required" in validation message showed, Save button disabled
  const latitudeInput = screen.getByTestId('latitude-input')
  const countryInput = await screen.findByTestId('country-input')

  // Wait for formik to initialize with fetched data before interacting
  await waitFor(() => expect(latitudeInput).toHaveValue('-17.3774'))

  await user.clear(latitudeInput)
  await user.click(countryInput)

  await screen.findByTestId('latitude-validation')

  expect(await screen.findByTestId('save-button-site-form')).toBeDisabled()

  // insert a number to latitude input, "Required" in validation message disappeared, Save button enabled
  await user.type(latitudeInput, '12')

  await waitFor(() => expect(screen.getByTestId('save-button-site-form')).toBeEnabled())

  // Clear longitude input field => "Required" in validation message showed, Save button disabled
  const longitudeInput = screen.getByTestId('longitude-input')

  await user.clear(longitudeInput)
  await user.click(countryInput)

  await screen.findByTestId('longitude-validation')

  expect(await screen.findByTestId('save-button-site-form')).toBeDisabled()

  // insert a number to longitude input, "Required" in validation message disappeared, Save button enabled
  await user.type(longitudeInput, '20')

  await waitFor(() => expect(screen.getByTestId('save-button-site-form')).toBeEnabled())
})

test('Edit Site page - enter invalid inputs to latitude shows inline error validation message "latitude should be between -90° and 90°"', async () => {
  const { dexiePerUserDataInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  const { user } = renderAuthenticatedOnline(
    <Routes>
      <Route path="/projects/:projectId/sites/:siteId" element={<Site isNewSite={false} />} />
    </Routes>,
    {
      initialEntries: ['/projects/5/sites/1'],
      dexiePerUserDataInstance,
      isSyncInProgressOverride: true,
    },
  )

  await waitForElementToBeRemoved(() => screen.queryByTestId('loading-indicator'))

  const latitudeInput = screen.getByTestId('latitude-input')
  const countryInput = screen.getByTestId('country-input')

  // Wait for formik to initialize with fetched data before interacting
  await waitFor(() => expect(latitudeInput).toHaveValue('-17.3774'))

  await user.clear(latitudeInput)
  await user.type(latitudeInput, '91')
  await user.click(countryInput)

  await screen.findByTestId('latitude-validation')

  await waitFor(() => expect(screen.getByTestId('save-button-site-form')).toBeDisabled())

  await user.clear(latitudeInput)
  await user.type(latitudeInput, '20')
  await user.click(countryInput)

  await waitFor(() => expect(screen.getByTestId('save-button-site-form')).toBeEnabled())
})

test('Edit Site page - enter invalid inputs to longitude shows inline error validation message "longitude should be between -180° and 180°"', async () => {
  const { dexiePerUserDataInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)
  const user = userEvent.setup()

  renderAuthenticatedOnline(
    <Routes>
      <Route path="/projects/:projectId/sites/:siteId" element={<Site isNewSite={false} />} />
    </Routes>,

    {
      initialEntries: ['/projects/5/sites/1'],
      dexiePerUserDataInstance,
      isSyncInProgressOverride: true,
    },
  )

  await waitForElementToBeRemoved(() => screen.queryByTestId('loading-indicator'))

  const longitudeInput = screen.getByTestId('longitude-input')
  const countryInput = screen.getByTestId('country-input')

  // Wait for formik to initialize with fetched data before interacting
  await waitFor(() => expect(longitudeInput).toHaveValue('179.4206'))

  await user.click(longitudeInput)
  await user.clear(longitudeInput)
  await user.type(longitudeInput, '181')
  await waitFor(() => expect(longitudeInput).toHaveValue('181'))
  await user.click(countryInput)

  await screen.findByTestId('longitude-validation')

  expect(await screen.findByTestId('save-button-site-form')).toBeDisabled()

  await user.clear(longitudeInput)
  await user.type(longitudeInput, '20')
  await user.click(countryInput)

  await waitFor(() => expect(screen.getByTestId('save-button-site-form')).toBeEnabled())
})

const renderEditSite = async ({ coordinates } = {}) => {
  const { dexiePerUserDataInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  if (coordinates) {
    const site = await dexiePerUserDataInstance.project_sites.get('1')

    await dexiePerUserDataInstance.project_sites.put({
      ...site,
      location: { ...site.location, coordinates },
    })
  }

  const { user } = renderAuthenticatedOnline(
    <Routes>
      <Route path="/projects/:projectId/sites/:siteId" element={<Site isNewSite={false} />} />
    </Routes>,
    {
      initialEntries: ['/projects/5/sites/1'],
      dexiePerUserDataInstance,
      isSyncInProgressOverride: true,
    },
  )

  await waitForElementToBeRemoved(() => screen.queryByTestId('loading-indicator'))

  return { user, dexiePerUserDataInstance }
}

test('Edit Site page - a 7th coordinate decimal is rounded to 6 when the field loses focus', async () => {
  const { user } = await renderEditSite()

  const latitudeInput = screen.getByTestId('latitude-input')

  await waitFor(() => expect(latitudeInput).toHaveDisplayValue('-17.3774'))

  await user.clear(latitudeInput)
  await user.type(latitudeInput, '12.1234567')
  await user.click(screen.getByTestId('country-input'))

  expect(latitudeInput).toHaveDisplayValue('12.123457')
})

test('Edit Site page - a coordinate typed with a comma decimal separator is stored as a number', async () => {
  const originalLanguage = navigator.language
  Object.defineProperty(navigator, 'language', { value: 'de-DE', configurable: true })

  try {
    const { user } = await renderEditSite()

    const latitudeInput = screen.getByTestId('latitude-input')
    const longitudeInput = screen.getByTestId('longitude-input')

    await waitFor(() => expect(latitudeInput).toHaveDisplayValue('-17,3774'))

    await user.clear(latitudeInput)
    await user.type(latitudeInput, '1,5')
    await user.click(screen.getByTestId('country-input'))

    // The swap moves the stored value into the other field, which formats it again from the
    // number. A string such as "1,5" would not survive that round trip.
    await user.click(screen.getAllByRole('button', { name: /sites.swap_coordinates/ })[0])

    expect(longitudeInput).toHaveDisplayValue('1,5')
    expect(latitudeInput).toHaveDisplayValue('179,4206')
  } finally {
    Object.defineProperty(navigator, 'language', { value: originalLanguage, configurable: true })
  }
})

test('Edit Site page - a negative coordinate can be typed and the coordinate fields ask for the full keyboard', async () => {
  const { user } = await renderEditSite()

  const latitudeInput = screen.getByTestId('latitude-input')
  const longitudeInput = screen.getByTestId('longitude-input')

  await waitFor(() => expect(latitudeInput).toHaveDisplayValue('-17.3774'))

  // The iOS numeric keypads have no minus key.
  expect(latitudeInput).toHaveAttribute('inputmode', 'text')
  expect(longitudeInput).toHaveAttribute('inputmode', 'text')

  await user.clear(latitudeInput)
  await user.type(latitudeInput, '-17.5')
  await user.click(screen.getByTestId('country-input'))

  expect(latitudeInput).toHaveDisplayValue('-17.5')
  expect(screen.queryByTestId('latitude-validation')).toBeEmptyDOMElement()
})

test('Edit Site page - the swap button swaps latitude and longitude', async () => {
  const { user } = await renderEditSite()

  const latitudeInput = screen.getByTestId('latitude-input')
  const longitudeInput = screen.getByTestId('longitude-input')

  await waitFor(() => expect(latitudeInput).toHaveDisplayValue('-17.3774'))

  await user.click(screen.getAllByRole('button', { name: /sites.swap_coordinates/ })[0])

  expect(latitudeInput).toHaveDisplayValue('179.4206')
  expect(longitudeInput).toHaveDisplayValue('-17.3774')
})

test('Edit Site page - moving through the untouched coordinates leaves the form clean', async () => {
  const { user } = await renderEditSite()

  const latitudeInput = screen.getByTestId('latitude-input')
  const longitudeInput = screen.getByTestId('longitude-input')

  await waitFor(() => expect(latitudeInput).toHaveDisplayValue('-17.3774'))

  await user.click(latitudeInput)
  await user.click(longitudeInput)
  await user.click(screen.getByTestId('country-input'))

  expect(latitudeInput).toHaveDisplayValue('-17.3774')
  expect(longitudeInput).toHaveDisplayValue('179.4206')
  expect(screen.getByTestId('save-button-site-form')).toBeDisabled()
})

test('Edit Site page - stored coordinates with more than 6 decimals are rounded when the field loses focus', async () => {
  const { user } = await renderEditSite({ coordinates: [179.42061234, -17.37741234] })

  const latitudeInput = screen.getByTestId('latitude-input')
  const longitudeInput = screen.getByTestId('longitude-input')

  await waitFor(() => expect(latitudeInput).toHaveDisplayValue('-17.37741234'))

  await user.click(latitudeInput)
  await user.click(longitudeInput)
  await user.click(screen.getByTestId('country-input'))

  expect(latitudeInput).toHaveDisplayValue('-17.377412')
  expect(longitudeInput).toHaveDisplayValue('179.420612')
  await waitFor(() => expect(screen.getByTestId('save-button-site-form')).toBeEnabled())
})

test('Edit Site page - Enter saves a coordinate edited down to a trailing decimal separator', async () => {
  const { user, dexiePerUserDataInstance } = await renderEditSite()

  const latitudeInput = screen.getByTestId('latitude-input')

  await waitFor(() => expect(latitudeInput).toHaveDisplayValue('-17.3774'))

  await user.type(screen.getByTestId('notes-textarea'), ' edited')
  await user.click(latitudeInput)
  await user.keyboard('{End}{Backspace}{Backspace}{Backspace}{Backspace}')
  expect(latitudeInput).toHaveDisplayValue('-17.')

  // In a browser, Enter submits the form through the save button, which sits outside it and
  // links to it with form="site-form". user-event does not simulate that, so submit the form
  // directly. The latitude field keeps focus, as it does on Enter.
  fireEvent.submit(latitudeInput.form)
  expect(latitudeInput).toHaveFocus()

  await waitFor(async () => {
    const savedSite = await dexiePerUserDataInstance.project_sites.get('1')
    expect(savedSite.notes).toMatch(/ edited$/)
    expect(savedSite.location.coordinates).toEqual([179.4206, -17])
  })
})

test('Edit Site page - Enter does not save a coordinate edited down to a lone minus sign', async () => {
  const { user, dexiePerUserDataInstance } = await renderEditSite()

  const latitudeInput = screen.getByTestId('latitude-input')

  await waitFor(() => expect(latitudeInput).toHaveDisplayValue('-17.3774'))

  await user.type(screen.getByTestId('notes-textarea'), ' edited')
  await user.click(latitudeInput)
  await user.keyboard('{End}' + '{Backspace}'.repeat(7))
  expect(latitudeInput).toHaveDisplayValue('-')

  await waitFor(() => expect(screen.getByTestId('save-button-site-form')).toBeDisabled())

  // Submit as Enter does: see the trailing decimal separator test above.
  fireEvent.submit(latitudeInput.form)
  expect(latitudeInput).toHaveFocus()

  await waitFor(() => expect(screen.getByTestId('latitude-validation')).not.toBeEmptyDOMElement())
  const savedSite = await dexiePerUserDataInstance.project_sites.get('1')
  expect(savedSite.notes).not.toMatch(/ edited$/)
  expect(savedSite.location.coordinates).toEqual([179.4206, -17.3774])
})
