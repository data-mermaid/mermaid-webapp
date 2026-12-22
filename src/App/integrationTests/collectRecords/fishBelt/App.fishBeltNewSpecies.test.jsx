import '@testing-library/jest-dom'
import { http, HttpResponse } from 'msw'
import React from 'react'

import {
  mockMermaidApiAllSuccessful,
  renderAuthenticatedOnline,
  screen,
  within,
} from '../../../../testUtilities/testingLibraryWithHelpers'

import App from '../../../App'
import { getMockDexieInstancesAllSuccess } from '../../../../testUtilities/mockDexie'

test('Fishbelt observations add new species - filling out new species form adds a new species to dexie and the observation fish name input', async () => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  const { user } = renderAuthenticatedOnline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: ['/projects/5/collecting/fishbelt/2'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  // loading indicator is weird in integration tests, so we wait for the page title
  await screen.findByTestId('record-form-title')

  mockMermaidApiAllSuccessful.use(
    http.post(
      `${import.meta.env.VITE_MERMAID_API}/pull/`,

      () => {
        return HttpResponse.json({
          fish_species: {
            updates: [
              {
                id: 'whatever',
                display_name: 'Nebrius ridens',
              },
            ],
          },
        })
      },
    ),
  )

  const fishbeltForm = screen.getByRole('form')
  const observationsTable = (await within(fishbeltForm).findAllByRole('table'))[0]

  const firstFishNameInput = within(observationsTable).getByDisplayValue(
    'Lethrinus rubrioperculatus',
  )

  await user.type(firstFishNameInput, 'supercalifragilistic')

  const noResultsButton = await screen.findByTestId('propose-new-species-button')

  await user.click(noResultsButton)

  const modal = screen.getByTestId('attribute-proposal-modal')

  const genusInput = await within(modal).findByTestId('attribute-label')
  const speciesInput = within(modal).getByTestId('new-attribute-name')

  await user.type(genusInput, 'Neb')

  const genusAutocompleteList = within(modal).getByRole('listbox')

  const nebriusOption = within(modal).getByRole('option', {
    name: 'Nebrius',
  })

  await user.selectOptions(genusAutocompleteList, nebriusOption)

  // note uppercase first letter. Species names must be transformed to lowercase
  await user.type(speciesInput, 'Ridens')

  const nextScreenButton = within(modal).getByTestId('next-form-page')

  await user.click(nextScreenButton)

  expect(await within(modal).findByTestId('proposed-summary'))

  const speciesNameElement = within(modal).getByTestId('proposed-attribute-type')
  const userNameElement = within(modal).getByTestId('proposed-attribute-user')
  const projectNameElement = within(modal).getByTestId('proposed-attribute-project')

  expect(within(userNameElement).getByText('W-FakeFirstNameOnline W-FakeLastNameOnline'))
  expect(within(projectNameElement).getByText('Project V'))
  expect(within(speciesNameElement).getByText('Nebrius ridens'))

  const submitButton = within(modal).getByTestId('submit-proposal-button')

  await user.click(submitButton)

  expect(screen.queryByTestId('attribute-proposal-modal')).not.toBeInTheDocument()
  const fishbeltFormAfterSubmit = screen.getByRole('form')

  expect(await within(fishbeltFormAfterSubmit).findByDisplayValue('Nebrius ridens'))

  //Expect success message

  const updatedSpeciesInOfflineStorage = await dexiePerUserDataInstance.fish_species.toArray()

  const newSpecies = updatedSpeciesInOfflineStorage.find(
    (species) => species.display_name === 'Nebrius ridens',
  )

  expect(newSpecies).toBeTruthy()
})

test('Fishbelt observations add new species - proposing new species that already exists results in no added species, and a toast message warning.', async () => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  const { user } = renderAuthenticatedOnline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: ['/projects/5/collecting/fishbelt/2'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  // loading indicator is weird in integration tests, so we wait for the page title

  await screen.findByTestId('record-form-title')

  const fishbeltForm = screen.getByRole('form')
  const observationsTable = (await within(fishbeltForm).findAllByRole('table'))[0]

  // need to wait until app loaded and offline storage hydration before getting species count
  const speciesInOfflineStorageCount = (await dexiePerUserDataInstance.fish_species.toArray())
    .length

  expect(speciesInOfflineStorageCount).toEqual(4)

  const firstFishNameInput = within(observationsTable).getByDisplayValue(
    'Lethrinus rubrioperculatus',
  )

  await user.type(firstFishNameInput, 'supercalifragilistic')

  const noResultsButton = await screen.findByTestId('propose-new-species-button')

  await user.click(noResultsButton)

  const modal = screen.getByTestId('attribute-proposal-modal')

  const genusInput = await within(modal).findByTestId('attribute-label')
  const speciesInput = within(modal).getByTestId('new-attribute-name')

  await user.type(genusInput, 'holo')

  const genusAutocompleteList = within(modal).getByRole('listbox')

  const hologymnosusOption = within(modal).getByRole('option', {
    name: 'Hologymnosus',
  })

  await user.selectOptions(genusAutocompleteList, hologymnosusOption)

  // note uppercase first letter. Species names must be transformed to lowercase
  await user.type(speciesInput, 'Longipes')

  const nextScreenButton = within(modal).getByTestId('next-form-page')

  await user.click(nextScreenButton)

  const submitButton = within(modal).getByTestId('submit-proposal-button')

  await user.click(submitButton)

  expect(screen.queryByTestId('attribute-proposal-modal')).not.toBeInTheDocument()
  const fishbeltFormAfterSubmit = screen.getByRole('form')

  // input display value is updated with *existing* species selected
  expect(await within(fishbeltFormAfterSubmit).findByDisplayValue('Hologymnosus longipes'))

  // Expect duplicate message toast popup

  const speciesInOfflineStorageCountAfterRedundantNewSpeciesSubmit = (
    await dexiePerUserDataInstance.fish_species.toArray()
  ).length

  const isSpeciesInOfflineStorageUnchanged =
    speciesInOfflineStorageCountAfterRedundantNewSpeciesSubmit === speciesInOfflineStorageCount

  expect(isSpeciesInOfflineStorageUnchanged).toBeTruthy()
})

test('Fishbelt observations add new species - fish info popover shows the newly proposed species and fish groupings remain available', async () => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  await dexiePerUserDataInstance.fish_groupings.put({
    id: 'mock-fish-grouping',
    name: 'Mock fish grouping',
    fish_attributes: [],
    biomass_constant_a: 0.01,
    biomass_constant_b: 3,
    biomass_constant_c: 1,
  })

  const { user } = renderAuthenticatedOnline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: ['/projects/5/collecting/fishbelt/2'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  // loading indicator is weird in integration tests, so we wait for the page title
  await screen.findByTestId('record-form-title')

  mockMermaidApiAllSuccessful.use(
    http.post(
      `${import.meta.env.VITE_MERMAID_API}/pull/`,

      () => {
        return HttpResponse.json({
          fish_species: {
            updates: [
              {
                id: 'newly-proposed-species',
                display_name: 'Nebrius ridens',
                name: 'ridens',
                genus: '018c6b47-9e6f-456d-8db2-ce1c91e8e1c4',
              },
            ],
          },
        })
      },
    ),
  )

  const fishbeltForm = screen.getByRole('form')
  const observationsTable = (await within(fishbeltForm).findAllByRole('table'))[0]

  const firstFishNameInput = within(observationsTable).getByDisplayValue(
    'Lethrinus rubrioperculatus',
  )

  await user.type(firstFishNameInput, 'supercalifragilistic')

  await user.click(await screen.findByTestId('propose-new-species-button'))

  const modal = screen.getByTestId('attribute-proposal-modal')

  const genusInput = await within(modal).findByTestId('attribute-label')
  const speciesInput = within(modal).getByTestId('new-attribute-name')

  await user.type(genusInput, 'Neb')

  await user.selectOptions(
    within(modal).getByRole('listbox'),
    within(modal).getByRole('option', { name: 'Nebrius' }),
  )

  await user.type(speciesInput, 'Ridens')

  await user.click(within(modal).getByTestId('next-form-page'))
  await within(modal).findByTestId('proposed-summary')
  await user.click(within(modal).getByTestId('submit-proposal-button'))

  expect(screen.queryByTestId('attribute-proposal-modal')).not.toBeInTheDocument()

  const fishbeltFormAfterSubmit = screen.getByRole('form')

  expect(await within(fishbeltFormAfterSubmit).findByDisplayValue('Nebrius ridens'))

  const observationsTableAfterSubmit = within(fishbeltFormAfterSubmit).getAllByRole('table')[0]
  const firstObservationRow = within(observationsTableAfterSubmit).getAllByRole('row')[1]

  // the fish info button is only displayed on hover, so we query it by label instead of role
  await user.click(within(firstObservationRow).getByLabelText('view_fish_info'))

  expect(
    await within(firstObservationRow).findByText('Nebrius ridens', { selector: 'label' }),
  ).toBeInTheDocument()

  // fish groupings are still offered as fish name options after proposing a species
  const secondFishNameInput = within(observationsTableAfterSubmit).getAllByLabelText('fish_name')[1]

  await user.clear(secondFishNameInput)
  await user.type(secondFishNameInput, 'Mock fish group')

  expect(await screen.findByRole('option', { name: 'Mock fish grouping' })).toBeInTheDocument()
})
