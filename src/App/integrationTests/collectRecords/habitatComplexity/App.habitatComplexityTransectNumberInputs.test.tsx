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

const RECORD_ID = '80'

const TRANSECT_NUMBER_INPUT_TEST_IDS = [
  'transect-number-input',
  'depth-input',
  'len-surveyed-input',
  'interval-size-input',
  'interval-start-input',
]

const renderHabitatComplexityRecord = async ({
  updateData = (data: { benthic_transect: Record<string, unknown> }) => data,
} = {}) => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  const collectRecord = await dexiePerUserDataInstance.table('collect_records').get(RECORD_ID)

  await dexiePerUserDataInstance.table('collect_records').put({
    ...collectRecord,
    data: updateData(collectRecord.data),
  })

  const { user } = renderAuthenticatedOffline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: [`/projects/5/collecting/habitatcomplexity/${RECORD_ID}`],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  await screen.findByTestId('loading-indicator')
  await waitForElementToBeRemoved(() => screen.queryByTestId('loading-indicator'))

  return { user, dexiePerUserDataInstance }
}

const saveAndGetData = async ({
  user,
  dexiePerUserDataInstance,
}: Awaited<ReturnType<typeof renderHabitatComplexityRecord>>) => {
  await user.click(screen.getByTestId('save-button'))
  await screen.findByTestId('saved-button')

  const savedRecord = await dexiePerUserDataInstance.table('collect_records').get(RECORD_ID)

  return savedRecord.data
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

describe('Habitat complexity transect number inputs', () => {
  test('depth typed with a comma decimal separator is saved as a number', async () => {
    await withGermanLocale(async () => {
      const { user, dexiePerUserDataInstance } = await renderHabitatComplexityRecord()
      const depthInput = screen.getByTestId('depth-input')

      await user.clear(depthInput)
      await user.type(depthInput, '1,5')
      await user.tab()

      const data = await saveAndGetData({ user, dexiePerUserDataInstance })

      expect(data.benthic_transect.depth).toBe(1.5)
    })
  })

  test('with interval size as interval start ticked, interval start shows interval size as typed and both save as numbers', async () => {
    await withGermanLocale(async () => {
      const { user, dexiePerUserDataInstance } = await renderHabitatComplexityRecord({
        updateData: (data) => ({ ...data, is_interval_size_as_start: true }),
      })
      const intervalSizeInput = screen.getByTestId('interval-size-input')

      await user.clear(intervalSizeInput)
      await user.type(intervalSizeInput, '0,5')
      await user.tab()

      expect(intervalSizeInput).toHaveDisplayValue('0,5')
      expect(screen.getByTestId('interval-start-input')).toHaveDisplayValue('0,5')

      const data = await saveAndGetData({ user, dexiePerUserDataInstance })

      expect(data.interval_size).toBe(0.5)
      expect(data.interval_start).toBe(0.5)
    })
  })

  test('ticking interval size as interval start copies an interval size of 0, and the rows show intervals', async () => {
    const { user, dexiePerUserDataInstance } = await renderHabitatComplexityRecord({
      updateData: (data) => ({
        ...data,
        is_interval_size_as_start: false,
        interval_size: 2,
        interval_start: 3,
      }),
    })
    const intervalSizeInput = screen.getByTestId('interval-size-input')

    await user.clear(intervalSizeInput)
    await user.type(intervalSizeInput, '0')
    await user.click(screen.getByTestId('interval-start-sync-checkbox'))

    expect(screen.getByTestId('interval-start-input')).toHaveDisplayValue('0')

    const intervalCells = screen.getAllByTestId('interval-cell')

    expect(intervalCells.length).toBeGreaterThan(0)
    intervalCells.forEach((intervalCell) => expect(intervalCell).toHaveTextContent('0'))

    const data = await saveAndGetData({ user, dexiePerUserDataInstance })

    expect(Number(data.interval_size)).toBe(0)
    expect(Number(data.interval_start)).toBe(0)
  })

  test('moving through every number field of a record saved as text leaves it saved', async () => {
    const { user } = await renderHabitatComplexityRecord({
      updateData: (data) => ({
        ...data,
        is_interval_size_as_start: false,
        interval_size: '2.00',
        interval_start: '0.00',
        benthic_transect: {
          ...data.benthic_transect,
          number: '5',
          depth: '20.0',
          len_surveyed: '10.0',
        },
      }),
    })

    for (const testId of TRANSECT_NUMBER_INPUT_TEST_IDS) {
      await user.click(screen.getByTestId(testId))
    }
    await user.tab()

    expect(screen.getByTestId('saved-button')).toBeInTheDocument()
  })
})
