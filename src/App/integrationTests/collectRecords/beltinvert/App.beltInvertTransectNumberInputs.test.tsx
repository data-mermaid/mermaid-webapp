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

const RECORD_ID = 'bi-1'

const TRANSECT_NUMBER_INPUT_TEST_IDS = [
  'transect-number-input',
  'depth-input',
  'len-surveyed-input',
]

const renderBeltInvertRecord = async ({
  updateTransect = (transect: Record<string, unknown>) => transect,
} = {}) => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  const collectRecord = await dexiePerUserDataInstance.table('collect_records').get(RECORD_ID)

  await dexiePerUserDataInstance.table('collect_records').put({
    ...collectRecord,
    data: {
      ...collectRecord.data,
      beltinvert_transect: updateTransect(collectRecord.data.beltinvert_transect),
    },
  })

  const { user } = renderAuthenticatedOffline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: [`/projects/5/collecting/macroinvertebrate/${RECORD_ID}`],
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
}: Awaited<ReturnType<typeof renderBeltInvertRecord>>) => {
  await user.click(screen.getByTestId('save-button'))
  await screen.findByTestId('saved-button')

  const savedRecord = await dexiePerUserDataInstance.table('collect_records').get(RECORD_ID)

  return savedRecord.data.beltinvert_transect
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

describe('Belt invert transect number inputs', () => {
  test('depth typed with a comma decimal separator is saved as a number', async () => {
    await withGermanLocale(async () => {
      const { user, dexiePerUserDataInstance } = await renderBeltInvertRecord()
      const depthInput = screen.getByTestId('depth-input')

      await user.clear(depthInput)
      await user.type(depthInput, '1,5')
      await user.tab()

      const transect = await saveAndGetTransect({ user, dexiePerUserDataInstance })

      expect(transect.depth).toBe(1.5)
    })
  })

  test('transect number refuses a decimal', async () => {
    const { user } = await renderBeltInvertRecord()
    const transectNumberInput = screen.getByTestId('transect-number-input')

    await user.clear(transectNumberInput)
    await user.type(transectNumberInput, '3.5')
    await user.tab()

    expect(transectNumberInput).toHaveDisplayValue('3')
  })

  test('moving through every number field of a record saved as text leaves it saved', async () => {
    const { user } = await renderBeltInvertRecord({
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
