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

const RECORD_ID = '90'

const TRANSECT_NUMBER_INPUT_TEST_IDS = [
  'transect-number-input',
  'depth-input',
  'len-surveyed-input',
  'quadrat-number-start-input',
  'quadrat-size-input',
  'num-quadrats-input',
  'num-points-per-quadrat-input',
]

const renderBpqRecord = async ({
  updateTransect = (transect: Record<string, unknown>) => transect,
} = {}) => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  const collectRecord = await dexiePerUserDataInstance.table('collect_records').get(RECORD_ID)

  await dexiePerUserDataInstance.table('collect_records').put({
    ...collectRecord,
    data: {
      ...collectRecord.data,
      quadrat_transect: updateTransect(collectRecord.data.quadrat_transect),
    },
  })

  const { user } = renderAuthenticatedOffline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: [`/projects/5/collecting/benthicpqt/${RECORD_ID}`],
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
}: Awaited<ReturnType<typeof renderBpqRecord>>) => {
  await user.click(screen.getByTestId('save-button'))
  await screen.findByTestId('saved-button')

  const savedRecord = await dexiePerUserDataInstance.table('collect_records').get(RECORD_ID)

  return savedRecord.data.quadrat_transect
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

describe('Benthic photo quadrat transect number inputs', () => {
  test('depth typed with a comma decimal separator is saved as a number', async () => {
    await withGermanLocale(async () => {
      const { user, dexiePerUserDataInstance } = await renderBpqRecord()
      const depthInput = screen.getByTestId('depth-input')

      await user.clear(depthInput)
      await user.type(depthInput, '1,5')
      await user.tab()

      const transect = await saveAndGetTransect({ user, dexiePerUserDataInstance })

      expect(transect.depth).toBe(1.5)
    })
  })

  test('depth is rounded to one decimal place', async () => {
    const { user, dexiePerUserDataInstance } = await renderBpqRecord()
    const depthInput = screen.getByTestId('depth-input')

    await user.clear(depthInput)
    await user.type(depthInput, '5.56')
    await user.tab()

    const transect = await saveAndGetTransect({ user, dexiePerUserDataInstance })

    expect(transect.depth).toBe(5.6)
  })

  test('transect number refuses a decimal', async () => {
    const { user } = await renderBpqRecord()
    const transectNumberInput = screen.getByTestId('transect-number-input')

    await user.clear(transectNumberInput)
    await user.type(transectNumberInput, '3.5')
    await user.tab()

    expect(transectNumberInput).toHaveDisplayValue('3')
  })

  test('quadrat size typed with a comma is rounded to two decimal places', async () => {
    await withGermanLocale(async () => {
      const { user, dexiePerUserDataInstance } = await renderBpqRecord()
      const quadratSizeInput = screen.getByTestId('quadrat-size-input')

      await user.clear(quadratSizeInput)
      await user.type(quadratSizeInput, '1,256')
      await user.tab()

      expect(quadratSizeInput).toHaveDisplayValue('1,26')

      const transect = await saveAndGetTransect({ user, dexiePerUserDataInstance })

      expect(transect.quadrat_size).toBe(1.26)
    })
  })

  test('an emptied depth stays empty and is saved as null', async () => {
    const { user, dexiePerUserDataInstance } = await renderBpqRecord()
    const depthInput = screen.getByTestId('depth-input')

    await user.clear(depthInput)
    await user.tab()

    expect(depthInput).toHaveDisplayValue('')

    const transect = await saveAndGetTransect({ user, dexiePerUserDataInstance })

    expect(transect.depth).toBeNull()
  })

  test('a quadrat number start and quadrat size saved empty reopen empty', async () => {
    await renderBpqRecord({
      updateTransect: (transect) => ({
        ...transect,
        quadrat_number_start: null,
        quadrat_size: null,
      }),
    })

    expect(screen.getByTestId('quadrat-number-start-input')).toHaveDisplayValue('')
    expect(screen.getByTestId('quadrat-size-input')).toHaveDisplayValue('')
  })

  test('a record without a quadrat number start or quadrat size opens with 1 in each', async () => {
    await renderBpqRecord({
      updateTransect: ({ quadrat_number_start: _start, quadrat_size: _size, ...transect }) =>
        transect,
    })

    expect(screen.getByTestId('quadrat-number-start-input')).toHaveDisplayValue('1')
    expect(screen.getByTestId('quadrat-size-input')).toHaveDisplayValue('1')
  })

  test('moving through every number field of a record saved as text leaves it saved', async () => {
    const { user } = await renderBpqRecord({
      updateTransect: (transect) => ({
        ...transect,
        number: '5',
        depth: '20.0',
        len_surveyed: '10.0',
        quadrat_number_start: '1',
        quadrat_size: '10.00',
        num_quadrats: '3',
        num_points_per_quadrat: '3',
      }),
    })

    await user.click(screen.getByTestId(TRANSECT_NUMBER_INPUT_TEST_IDS[0]))
    for (const testId of TRANSECT_NUMBER_INPUT_TEST_IDS.slice(1)) {
      await user.click(screen.getByTestId(testId))
    }
    await user.tab()

    expect(screen.getByTestId('saved-button')).toBeInTheDocument()
  })

  test('tabbing through a value with more decimal places than the API stores rounds it and marks the form changed', async () => {
    const { user, dexiePerUserDataInstance } = await renderBpqRecord({
      updateTransect: (transect) => ({ ...transect, quadrat_size: 1.256 }),
    })

    await user.click(screen.getByTestId('quadrat-size-input'))
    await user.tab()

    expect(screen.getByTestId('save-button')).toBeInTheDocument()

    const transect = await saveAndGetTransect({ user, dexiePerUserDataInstance })

    expect(transect.quadrat_size).toBe(1.26)
  })
})
