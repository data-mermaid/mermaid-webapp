import { describe, expect, test } from 'vitest'
import '@testing-library/jest-dom'
import React from 'react'

import {
  screen,
  renderAuthenticatedOffline,
  waitForElementToBeRemoved,
} from '../../../../testUtilities/testingLibraryWithHelpers'
import { getMockDexieInstancesAllSuccess } from '../../../../testUtilities/mockDexie'
import { initiallyHydrateOfflineStorageWithMockData } from '../../../../testUtilities/initiallyHydrateOfflineStorageWithMockData'
import App from '../../../App'

const RECORD_ID = '60'

// Number is read-only, so it is not focused here.
const EDITABLE_NUMBER_INPUT_TEST_IDS = ['depth-input', 'quadrat-size-input']

const renderBleachingRecord = async ({
  updateQuadratCollection = (collection: Record<string, unknown>) => collection,
} = {}) => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  const collectRecord = await dexiePerUserDataInstance.table('collect_records').get(RECORD_ID)

  await dexiePerUserDataInstance.table('collect_records').put({
    ...collectRecord,
    data: {
      ...collectRecord.data,
      quadrat_collection: updateQuadratCollection(collectRecord.data.quadrat_collection),
    },
  })

  const { user } = renderAuthenticatedOffline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: [`/projects/5/collecting/bleachingqc/${RECORD_ID}`],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  await screen.findByTestId('loading-indicator')
  await waitForElementToBeRemoved(() => screen.queryByTestId('loading-indicator'))

  return { user, dexiePerUserDataInstance }
}

const saveAndGetQuadratCollection = async ({
  user,
  dexiePerUserDataInstance,
}: Awaited<ReturnType<typeof renderBleachingRecord>>) => {
  await user.click(screen.getByTestId('save-button'))
  await screen.findByTestId('saved-button')

  const savedRecord = await dexiePerUserDataInstance.table('collect_records').get(RECORD_ID)

  return savedRecord.data.quadrat_collection
}

const withGermanLocale = async (callback: () => Promise<void>) => {
  const originalLanguage = navigator.language
  Object.defineProperty(navigator, 'language', { value: 'de-DE', configurable: true })
  try {
    await callback()
  } finally {
    Object.defineProperty(navigator, 'language', { value: originalLanguage, configurable: true })
  }
}

describe('Bleaching quadrat collection number inputs', () => {
  test('depth typed with a comma decimal separator is saved as a number', async () => {
    await withGermanLocale(async () => {
      const { user, dexiePerUserDataInstance } = await renderBleachingRecord()
      const depthInput = screen.getByTestId('depth-input')

      await user.clear(depthInput)
      await user.type(depthInput, '1,5')
      await user.tab()

      const quadratCollection = await saveAndGetQuadratCollection({
        user,
        dexiePerUserDataInstance,
      })

      expect(quadratCollection.depth).toBe(1.5)
    })
  })

  test('quadrat size typed with a comma is rounded to two decimal places', async () => {
    await withGermanLocale(async () => {
      const { user, dexiePerUserDataInstance } = await renderBleachingRecord()
      const quadratSizeInput = screen.getByTestId('quadrat-size-input')

      await user.clear(quadratSizeInput)
      await user.type(quadratSizeInput, '1,256')
      await user.tab()

      expect(quadratSizeInput).toHaveDisplayValue('1,26')

      const quadratCollection = await saveAndGetQuadratCollection({
        user,
        dexiePerUserDataInstance,
      })

      expect(quadratCollection.quadrat_size).toBe(1.26)
    })
  })

  test('moving through every number field of a record saved as text leaves it saved', async () => {
    const { user } = await renderBleachingRecord({
      updateQuadratCollection: (collection) => ({
        ...collection,
        number: '5',
        depth: '20.0',
        quadrat_size: '10.00',
      }),
    })

    expect(screen.getByTestId('number-input')).toBeDisabled()

    for (const testId of EDITABLE_NUMBER_INPUT_TEST_IDS) {
      await user.click(screen.getByTestId(testId))
    }
    await user.tab()

    expect(screen.getByTestId('saved-button')).toBeInTheDocument()
  })
})
