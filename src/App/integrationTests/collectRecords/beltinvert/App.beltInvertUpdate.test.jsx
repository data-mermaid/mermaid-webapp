import { describe, expect, test } from 'vitest'
import '@testing-library/jest-dom'
import React from 'react'

import {
  screen,
  renderAuthenticatedOffline,
  within,
  waitFor,
  waitForElementToBeRemoved,
} from '../../../../testUtilities/testingLibraryWithHelpers'
import { getMockDexieInstancesAllSuccess } from '../../../../testUtilities/mockDexie'
import { initiallyHydrateOfflineStorageWithMockData } from '../../../../testUtilities/initiallyHydrateOfflineStorageWithMockData'
import App from '../../../App'

const ONE_CM_SIZE_BIN_ID = 'ab91e41a-c0d5-477f-baf3-f0571d7c0dcf'
const FIVE_CM_SIZE_BIN_ID = 'f0c1e3d5-4a7b-4f8e-9c6e-2f1b5c3d9e2a'

const renderBeltInvertRecord = async ({
  sizeBin,
  updateObservation = (observation) => observation,
}) => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  const collectRecord = await dexiePerUserDataInstance.collect_records.get('bi-2')

  await dexiePerUserDataInstance.collect_records.put({
    ...collectRecord,
    data: {
      ...collectRecord.data,
      beltinvert_transect: { ...collectRecord.data.beltinvert_transect, size_bin: sizeBin },
      obs_belt_inverts: collectRecord.data.obs_belt_inverts.map(updateObservation),
    },
  })

  const { user } = renderAuthenticatedOffline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: ['/projects/5/collecting/macroinvertebrate/bi-2'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  await screen.findByTestId('loading-indicator')
  await waitForElementToBeRemoved(() => screen.queryByTestId('loading-indicator'))

  return { user, dexiePerUserDataInstance }
}

describe('Offline', () => {
  test('Edit belt invert save success shows toast message and proper record information', async () => {
    const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

    // make sure there is a collect record to edit in dexie
    await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

    const { user } = renderAuthenticatedOffline(
      <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
      {
        initialEntries: ['/projects/5/collecting/macroinvertebrate/bi-2'],
        dexiePerUserDataInstance,
        dexieCurrentUserInstance,
      },
    )

    await screen.findByTestId('loading-indicator')
    await waitForElementToBeRemoved(() => screen.queryByTestId('loading-indicator'))

    await user.clear(screen.getByTestId('depth-input'))
    await user.type(screen.getByTestId('depth-input'), '45')

    await user.click(screen.getByTestId('save-button'))

    expect(await screen.findByTestId('saved-button'))

    expect(screen.getByTestId('site-select')).toHaveDisplayValue('Site D')
    expect(screen.getByTestId('management-select')).toHaveDisplayValue(
      'Management Regimes C [Management Regimes 3]',
    )
    expect(screen.getByTestId('depth-input')).toHaveValue('45')
    expect(screen.getByTestId('sample-date-input')).toHaveValue('2021-03-02')
    expect(screen.getByTestId('sample-time-input')).toHaveValue('11:55')
    expect(screen.getByTestId('transect-number-input')).toHaveValue('2')
    expect(screen.getByTestId('label-input')).toHaveValue('FB-2')
    expect(screen.getByTestId('len-surveyed-input')).toHaveValue('6')
    expect(screen.getByTestId('width-select')).toHaveDisplayValue('2 m')
    expect(screen.getByTestId('size-bin-select')).toHaveDisplayValue('5.0')
    expect(screen.getByTestId('reef-slope-select')).toHaveDisplayValue('flat')
    expect(screen.getByTestId('visibility-select')).toHaveDisplayValue('<1m - bad')
    expect(screen.getByTestId('current-select')).toHaveDisplayValue('moderate')
    expect(screen.getByTestId('relative-depth-select')).toHaveDisplayValue('deep')
    expect(screen.getByTestId('tide-select')).toHaveDisplayValue('high')
    expect(screen.getByTestId('notes-textarea')).toHaveValue('some fish notes')
  })

  test('Edit belt invert displays size 0 as 0.0', async () => {
    const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

    await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

    const collectRecordToEdit = await dexiePerUserDataInstance.collect_records.get('bi-2')
    const updatedRecord = {
      ...collectRecordToEdit,
      data: {
        ...collectRecordToEdit.data,
        beltinvert_transect: {
          ...collectRecordToEdit.data.beltinvert_transect,
          size_bin: 'ab91e41a-c0d5-477f-baf3-f0571d7c0dcf',
        },
        obs_belt_inverts: collectRecordToEdit.data.obs_belt_inverts.map((observation, index) => {
          if (index === 0) {
            return {
              ...observation,
              size: 0,
            }
          }

          return observation
        }),
      },
    }

    await dexiePerUserDataInstance.collect_records.put(updatedRecord)

    renderAuthenticatedOffline(<App dexieCurrentUserInstance={dexieCurrentUserInstance} />, {
      initialEntries: ['/projects/5/collecting/macroinvertebrate/bi-2'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    })

    await screen.findByTestId('loading-indicator')
    await waitForElementToBeRemoved(() => screen.queryByTestId('loading-indicator'))

    expect(screen.getByDisplayValue('0.0')).toBeInTheDocument()
  })

  test.skip('(TODO - TEST TECH DEBT) Edit belt invert save stores properly formatted belt invert observations in dexie', async () => {
    const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

    await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

    const { user } = renderAuthenticatedOffline(
      <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
      {
        initialEntries: ['/projects/5/collecting/macroinvertebrate/bi-2'],
        dexiePerUserDataInstance,
        dexieCurrentUserInstance,
      },
    )

    // test all observers format too
    const addObservationButton = await screen.findByRole('button', {
      name: 'Add Row',
    })

    await user.click(addObservationButton)

    const observationsTable = (await screen.findAllByRole('table'))[0]

    const observationRows = await within(observationsTable).findAllByRole('row')

    // 4 observations + 1 header row
    expect(observationRows.length).toEqual(5)

    const newInvertNameInput = screen.getAllByLabelText('Macroinvertebrate Name')[3]
    // the first record technically has two size inputs (because its 50+), so this one is at index 4
    const newSizeInput = screen.getAllByLabelText('Size (cm)')[4]
    const newCountInput = screen.getAllByLabelText('Count')[3]

    await user.type(newInvertNameInput, 'neb')

    const invertNameList = screen.getAllByRole('listbox')[3]

    const nebriusOption = screen.getByRole('option', {
      name: 'Nebrius',
    })

    await user.selectOptions(invertNameList, nebriusOption)

    await user.selectOptions(newSizeInput, '37.5')

    await user.type(newCountInput, '88')

    await user.click(screen.getByTestId('save-button'))

    expect(await screen.findByTestId('saved-button'))
    const savedCollectRecords = await dexiePerUserDataInstance.collect_records.toArray()

    const updatedCollectRecord = savedCollectRecords.filter((record) => record.id === '2')[0]

    const newObservation = updatedCollectRecord.data.obs_belt_inverts[3]

    expect(newObservation.invert_attribute).toEqual('018c6b47-9e6f-456d-8db2-ce1c91e8e1c4')
    expect(newObservation.count).toEqual(88)
    expect(newObservation.size).toEqual(37.5)
  })
  test.skip('(TODO - TEST TECH DEBT) Edit belt invert save stores properly formatted belt invert observations in dexie for 50+ observation size input', async () => {
    const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

    await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

    const { user } = renderAuthenticatedOffline(
      <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
      {
        initialEntries: ['/projects/5/collecting/macroinvertebrate/bi-2'],
        dexiePerUserDataInstance,
        dexieCurrentUserInstance,
      },
    )

    // test all observers format too
    const addObservationButton = await screen.findByRole('button', {
      name: 'Add Row',
    })

    await user.click(addObservationButton)

    const observationsTable = (await screen.findAllByRole('table'))[0]

    const observationRows = await within(observationsTable).findAllByRole('row')

    // 4 observations + 1 header row
    expect(observationRows.length).toEqual(5)

    // the first record technically has two size inputs (because its 50+), so this one is at index 4
    const newSizeInput = screen.getAllByLabelText('Size (cm)')[4]

    await user.selectOptions(newSizeInput, '50')

    const newSizePlus50Input = screen.getAllByLabelText('Size (cm)')[5]

    // we cant use user.clear or {backspace} for whatever reason here. Maybe related to this issue https://github.com/testing-library/user-event/issues/356
    // so this typing is just appending to the existing '50' in the input.
    await user.type(newSizePlus50Input, '367')

    await user.click(screen.getByTestId('save-button'))

    expect(await screen.findByTestId('saved-button'))
    const savedCollectRecord = (await dexiePerUserDataInstance.collect_records.toArray()).find(
      (record) => record.id === '2',
    )

    const newObservation = savedCollectRecord.data.obs_belt_inverts[3]

    expect(newObservation.size).toEqual(50367)
  })
  test.skip('(TODO - TEST TECH DEBT) Edit belt invert save failure shows toast message with new edits persisting', async () => {
    const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

    await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

    // make sure the next save will fail
    dexiePerUserDataInstance.collect_records.put = vi.fn().mockRejectedValueOnce()

    const { user } = renderAuthenticatedOffline(
      <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
      {
        initialEntries: ['/projects/5/collecting/macroinvertebrate/bi-2'],
        dexiePerUserDataInstance,
        dexieCurrentUserInstance,
      },
    )

    await screen.findByTestId('loading-indicator')
    await waitForElementToBeRemoved(() => screen.queryByTestId('loading-indicator'))

    // make an unsaved change
    const depthInput = screen.getByTestId('depth-input')

    await user.clear(depthInput)
    await user.type(depthInput, '45')
    await waitFor(() => expect(depthInput).toHaveValue('45'))

    await user.click(screen.getByTestId('save-button'))

    expect(await screen.findByTestId('save-button'))

    expect(await screen.findByTestId('depth-input')).toHaveValue('45')
  })

  test('count keeps whole numbers', async () => {
    const { user } = await renderBeltInvertRecord({ sizeBin: ONE_CM_SIZE_BIN_ID })

    const countInput = screen.getAllByTestId('invert-count-input')[0]

    await user.clear(countInput)
    await user.type(countInput, '12.5')
    await user.tab()

    expect(countInput).toHaveDisplayValue('12')
  })

  test('sizes and counts saved as text by older versions are saved back as numbers', async () => {
    const { user, dexiePerUserDataInstance } = await renderBeltInvertRecord({
      sizeBin: ONE_CM_SIZE_BIN_ID,
      updateObservation: (observation) => ({
        ...observation,
        size: String(observation.size),
        count: String(observation.count),
      }),
    })

    const firstCountInput = screen.getAllByTestId('invert-count-input')[0]

    await user.clear(firstCountInput)
    await user.type(firstCountInput, '7')
    await user.click(screen.getByTestId('save-button'))
    await screen.findByTestId('saved-button')

    const savedRecord = await dexiePerUserDataInstance.collect_records.get('bi-2')
    const untouchedObservation = savedRecord.data.obs_belt_inverts[1]

    expect(untouchedObservation.size).toBe(12.5)
    expect(untouchedObservation.count).toBe(2)
  })

  test('changing the size bin clears sizes to null', async () => {
    const { user, dexiePerUserDataInstance } = await renderBeltInvertRecord({
      sizeBin: FIVE_CM_SIZE_BIN_ID,
    })

    await user.selectOptions(
      screen.getByTestId('size-bin').querySelector('select'),
      ONE_CM_SIZE_BIN_ID,
    )
    await user.click(await screen.findByRole('button', { name: 'clear_size_values' }))
    await user.click(screen.getByTestId('save-button'))
    await screen.findByTestId('saved-button')

    const savedRecord = await dexiePerUserDataInstance.collect_records.get('bi-2')

    expect(savedRecord.data.obs_belt_inverts.map((observation) => observation.size)).toEqual([
      null,
      null,
      null,
    ])
  })
})
