import { describe, expect, test } from 'vitest'
import '@testing-library/jest-dom'
import React from 'react'

import {
  screen,
  within,
  renderAuthenticatedOffline,
  waitForElementToBeRemoved,
} from '../../../../testUtilities/testingLibraryWithHelpers'
import { getMockDexieInstancesAllSuccess } from '../../../../testUtilities/mockDexie'
import { initiallyHydrateOfflineStorageWithMockData } from '../../../../testUtilities/initiallyHydrateOfflineStorageWithMockData'
import App from '../../../App'

const RECORD_ID = '1'
// Record 1's observations are empty, so its biomass is always 0. Record 2 has fish observations.
const RECORD_WITH_FISH_ID = '2'

const TRANSECT_NUMBER_INPUT_TEST_IDS = [
  'transect-number-input',
  'depth-input',
  'len-surveyed-input',
]

const renderFishBeltRecord = async ({
  recordId = RECORD_ID,
  updateTransect = (transect: Record<string, unknown>) => transect,
} = {}) => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  const collectRecord = await dexiePerUserDataInstance.table('collect_records').get(recordId)

  await dexiePerUserDataInstance.table('collect_records').put({
    ...collectRecord,
    data: {
      ...collectRecord.data,
      fishbelt_transect: updateTransect(collectRecord.data.fishbelt_transect),
    },
  })

  const { user } = renderAuthenticatedOffline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: [`/projects/5/collecting/fishbelt/${recordId}`],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  await screen.findByTestId('loading-indicator')
  await waitForElementToBeRemoved(() => screen.queryByTestId('loading-indicator'))

  return { user, dexiePerUserDataInstance }
}

const saveAndGetTransect = async ({
  user,
  dexiePerUserDataInstance,
}: Awaited<ReturnType<typeof renderFishBeltRecord>>) => {
  await user.click(screen.getByTestId('save-button'))
  await screen.findByTestId('saved-button')

  const savedRecord = await dexiePerUserDataInstance.table('collect_records').get(RECORD_ID)

  return savedRecord.data.fishbelt_transect
}

const getTotalBiomass = () =>
  Number(within(screen.getByRole('row', { name: /total_biomass/ })).getByRole('cell').textContent)

const withGermanLocale = async (callback: () => Promise<void>) => {
  const originalLanguage = navigator.language
  Object.defineProperty(navigator, 'language', { value: 'de-DE', configurable: true })
  try {
    await callback()
  } finally {
    Object.defineProperty(navigator, 'language', { value: originalLanguage, configurable: true })
  }
}

describe('Fish belt transect number inputs', () => {
  test('depth typed with a comma decimal separator is saved as a number', async () => {
    await withGermanLocale(async () => {
      const { user, dexiePerUserDataInstance } = await renderFishBeltRecord()
      const depthInput = screen.getByTestId('depth-input')

      await user.clear(depthInput)
      await user.type(depthInput, '1,5')
      await user.tab()

      const transect = await saveAndGetTransect({ user, dexiePerUserDataInstance })

      expect(transect.depth).toBe(1.5)
    })
  })

  test('changing length surveyed updates the total biomass', async () => {
    const { user } = await renderFishBeltRecord({
      recordId: RECORD_WITH_FISH_ID,
      updateTransect: (transect) => ({ ...transect, len_surveyed: 10 }),
    })
    const biomassForTenMetres = getTotalBiomass()
    const lengthSurveyedInput = screen.getByTestId('len-surveyed-input')

    expect(biomassForTenMetres).toBeGreaterThan(0)

    await user.clear(lengthSurveyedInput)
    await user.type(lengthSurveyedInput, '20')
    await user.tab()

    // Biomass is per area, so twice the length surveyed gives about half the biomass.
    expect(getTotalBiomass()).toBeCloseTo(biomassForTenMetres / 2, 0)
  })

  test('moving through every number field of a record saved as text leaves it saved', async () => {
    const { user } = await renderFishBeltRecord({
      updateTransect: (transect) => ({
        ...transect,
        number: '5',
        depth: '20.0',
        len_surveyed: '10.0',
      }),
    })

    for (const testId of TRANSECT_NUMBER_INPUT_TEST_IDS) {
      await user.click(screen.getByTestId(testId))
    }
    await user.tab()

    expect(screen.getByTestId('saved-button')).toBeInTheDocument()
  })
})
