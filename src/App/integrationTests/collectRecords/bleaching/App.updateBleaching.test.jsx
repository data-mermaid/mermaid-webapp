import { describe, expect, test } from 'vitest'
import '@testing-library/jest-dom'
import React from 'react'

import {
  screen,
  renderAuthenticatedOffline,
  waitForElementToBeRemoved,
  within,
} from '../../../../testUtilities/testingLibraryWithHelpers'
import { getMockDexieInstancesAllSuccess } from '../../../../testUtilities/mockDexie'
import { initiallyHydrateOfflineStorageWithMockData } from '../../../../testUtilities/initiallyHydrateOfflineStorageWithMockData'
import App from '../../../App'

const COUNT_PROPERTIES = [
  'count_normal',
  'count_pale',
  'count_20',
  'count_50',
  'count_80',
  'count_100',
  'count_dead',
]

const PERCENT_COVER_TEST_IDS = ['percent-hard-input', 'percent-soft-input', 'percent-algae-input']

const countsAsText = (observation) => ({
  ...observation,
  ...Object.fromEntries(
    COUNT_PROPERTIES.map((property) => [property, String(observation[property])]),
  ),
})

const renderBleachingRecord = async ({ updateRecordData = (data) => data } = {}) => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  const collectRecord = await dexiePerUserDataInstance.collect_records.get('60')

  await dexiePerUserDataInstance.collect_records.put({
    ...collectRecord,
    data: updateRecordData(collectRecord.data),
  })

  const { user } = renderAuthenticatedOffline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: ['/projects/5/collecting/bleachingqc/60'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  await screen.findByTestId('loading-indicator')
  await waitForElementToBeRemoved(() => screen.queryByTestId('loading-indicator'))

  return { user, dexiePerUserDataInstance }
}

const saveAndGetRecord = async ({ user, dexiePerUserDataInstance }) => {
  await user.click(screen.getByTestId('save-button'))
  await screen.findByTestId('saved-button')

  return dexiePerUserDataInstance.collect_records.get('60')
}

const changeDepth = async (user) => {
  const depthInput = screen.getByTestId('depth-input')

  await user.clear(depthInput)
  await user.type(depthInput, '45')
}

describe('Offline', () => {
  test('Edit Bleaching collect record save success shows toast message and proper record information', async () => {
    const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

    // make sure there is a collect record to edit in dexie
    await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

    const { user } = renderAuthenticatedOffline(
      <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
      {
        initialEntries: ['/projects/5/collecting/bleachingqc/60'],
        dexiePerUserDataInstance,
        dexieCurrentUserInstance,
      },
    )

    // make a change

    await user.clear(await screen.findByTestId('depth-input'))
    await user.type(screen.getByTestId('depth-input'), '45')

    await user.click(screen.getByTestId('save-button'))

    expect(await screen.findByTestId('saved-button'))

    // Site select
    expect(screen.getByDisplayValue('Site C'))
    // Management select
    expect(screen.getByDisplayValue('Management Regimes C [Management Regimes 3]'))
    expect(screen.getByTestId('depth-input')).toHaveValue('45')
    expect(screen.getByTestId('sample-date-input')).toHaveValue('2020-04-19')
    expect(screen.getByTestId('sample-time-input')).toHaveValue('11:55')
    expect(screen.getByTestId('label-input')).toHaveValue('FB-1')
    expect(screen.getByTestId('quadrat-size-input')).toHaveValue('10')
    // Visibility select on <1m - bad
    expect(screen.getByDisplayValue('<1m - bad'))
    // Current select on moderate
    expect(screen.getByDisplayValue('moderate'))
    // Relative Depth select on deep
    expect(screen.getByDisplayValue('deep'))
    // Tide select on high
    expect(screen.getByDisplayValue('high'))

    expect(screen.getByTestId('notes-textarea')).toHaveValue('some fish notes')
  })
  test('Edit Bleaching collect record save stores properly formatted Bleaching collect record colonies bleached observations in dexie', async () => {
    const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

    await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

    const { user } = renderAuthenticatedOffline(
      <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
      {
        initialEntries: ['/projects/5/collecting/bleachingqc/60'],
        dexiePerUserDataInstance,
        dexieCurrentUserInstance,
      },
    )

    const addObservationButton = (await screen.findAllByTestId('add-observation-row'))[0]

    await user.click(addObservationButton)

    const coloniesBleachedObservationTable = await screen.findByTestId('observations-section-table')

    const observationRows = await within(coloniesBleachedObservationTable).findAllByRole('row')

    // 4 observations + 2 header rows
    expect(observationRows.length).toEqual(6)

    const newBenthicAttributeInput = screen.getAllByTestId('benthic-attribute-input')[3]
    const newGrowthFromInput = screen.getAllByTestId('growth-form-select')[3]
    const newNormalInput = screen.getAllByTestId('count-normal-input')[3]
    const newPaleInput = screen.getAllByTestId('count-pale-input')[3]
    const new20BleachedInput = screen.getAllByTestId('count-20-input')[3]
    const new50BleachedInput = screen.getAllByTestId('count-50-input')[3]
    const new80BleachedInput = screen.getAllByTestId('count-80-input')[3]
    const new100BleachedInput = screen.getAllByTestId('count-100-input')[3]
    const newRecentlyDeadInput = screen.getAllByTestId('count-recently-dead-input')[3]

    await user.type(newBenthicAttributeInput, 'dead')

    const benthicAttributeList = screen.getAllByRole('listbox')[3]

    const deadCoralOption = screen.getByRole('option', {
      name: 'Dead Coral with Algae',
    })

    await user.selectOptions(benthicAttributeList, deadCoralOption)

    await user.selectOptions(newGrowthFromInput, 'Columnar')

    await user.clear(newNormalInput)
    await user.clear(newPaleInput)
    await user.clear(new20BleachedInput)
    await user.clear(new50BleachedInput)
    await user.clear(new80BleachedInput)
    await user.clear(new100BleachedInput)
    await user.clear(newRecentlyDeadInput)

    await user.type(newNormalInput, '1')
    await user.type(newPaleInput, '1')
    await user.type(new20BleachedInput, '1')
    await user.type(new50BleachedInput, '1')
    await user.type(new80BleachedInput, '1')
    await user.type(new100BleachedInput, '1')
    await user.type(newRecentlyDeadInput, '1')

    await user.click(screen.getByTestId('save-button'))

    expect(await screen.findByTestId('saved-button'))
    const savedCollectRecords = await dexiePerUserDataInstance.collect_records.toArray()

    const updatedCollectRecord = savedCollectRecords.filter((record) => record.id === '60')[0]

    const newObservation = updatedCollectRecord.data.obs_colonies_bleached[3]

    expect(newObservation.attribute).toEqual('fcf25ee3-701b-4d15-9a17-71f40406db4c')
    expect(newObservation.growth_form).toEqual('cbff6080-6387-44e5-b7ad-35f35f3db3a7')
    expect(newObservation.count_dead).toEqual(1)
    expect(newObservation.count_normal).toEqual(1)
    expect(newObservation.count_pale).toEqual(1)
    expect(newObservation.count_20).toEqual(1)
    expect(newObservation.count_50).toEqual(1)
    expect(newObservation.count_80).toEqual(1)
    expect(newObservation.count_100).toEqual(1)
  })
  test('Edit Bleaching collect record save stores properly formatted Bleaching percent observations in dexie', async () => {
    const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

    await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

    const { user } = renderAuthenticatedOffline(
      <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
      {
        initialEntries: ['/projects/5/collecting/bleachingqc/60'],
        dexiePerUserDataInstance,
        dexieCurrentUserInstance,
      },
    )

    const addObservationButton = (await screen.findAllByTestId('add-observation-row'))[1]

    await user.click(addObservationButton)

    const percentCoverObservationsTable = await screen.findByTestId('observations2-section-table')

    const observationRows = await within(percentCoverObservationsTable).findAllByRole('row')

    // 4 observations + 1 header row
    expect(observationRows.length).toEqual(5)

    const newHardCoralInput = screen.getAllByTestId('percent-hard-input')[3]
    const newSoftCoralInput = screen.getAllByTestId('percent-soft-input')[3]
    const newMacroalgaeInput = screen.getAllByTestId('percent-algae-input')[3]

    await user.type(newHardCoralInput, '8')
    await user.type(newSoftCoralInput, '8')
    await user.type(newMacroalgaeInput, '8')

    await user.click(screen.getByTestId('save-button'))

    expect(await screen.findByTestId('saved-button'))
    const savedCollectRecords = await dexiePerUserDataInstance.collect_records.toArray()

    const updatedCollectRecord = savedCollectRecords.filter((record) => record.id === '60')[0]

    const newObservation = updatedCollectRecord.data.obs_quadrat_benthic_percent[3]

    expect(newObservation.percent_algae).toEqual(8)
    expect(newObservation.percent_hard).toEqual(8)
    expect(newObservation.percent_soft).toEqual(8)
    expect(newObservation.quadrat_number).toEqual(4) // quadrat numner is autogenerated, so a number not a string from an input
  })
  test('Edit Bleaching collect record save failure shows toast message with new edits persisting', async () => {
    const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

    await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

    // make sure the next save will fail
    dexiePerUserDataInstance.collect_records.put = vi.fn().mockRejectedValueOnce()

    const { user } = renderAuthenticatedOffline(
      <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
      {
        initialEntries: ['/projects/5/collecting/bleachingqc/60'],
        dexiePerUserDataInstance,
        dexieCurrentUserInstance,
      },
    )

    // make an unsaved change
    const depthInput = await screen.findByTestId('depth-input')

    await user.clear(depthInput)
    await user.type(depthInput, '45')
    await user.click(screen.getByTestId('save-button'))

    expect(await screen.findByTestId('save-button'))

    expect(await screen.findByTestId('depth-input')).toHaveValue('45')
  })

  test('colony counts keep whole numbers', async () => {
    const { user } = await renderBleachingRecord()

    const countInput = screen.getAllByTestId('count-normal-input')[0]

    await user.clear(countInput)
    await user.type(countInput, '12.5')
    await user.tab()

    expect(countInput).toHaveDisplayValue('12')
  })

  test.each(PERCENT_COVER_TEST_IDS)('%s keeps up to two decimal places', async (testId) => {
    const { user } = await renderBleachingRecord()

    const percentInput = screen.getAllByTestId(testId)[0]

    expect(percentInput).toHaveAttribute('inputmode', 'decimal')

    await user.clear(percentInput)
    await user.type(percentInput, '12.5')
    await user.tab()

    expect(percentInput).toHaveDisplayValue('12.5')

    await user.clear(percentInput)
    await user.type(percentInput, '12.346')
    await user.tab()

    expect(percentInput).toHaveDisplayValue('12.35')
  })

  test('percent cover saved as text by older versions is saved back as numbers', async () => {
    const { user, dexiePerUserDataInstance } = await renderBleachingRecord()

    await changeDepth(user)

    const savedRecord = await saveAndGetRecord({ user, dexiePerUserDataInstance })
    const { percent_hard, percent_soft, percent_algae } =
      savedRecord.data.obs_quadrat_benthic_percent[1]

    expect({ percent_hard, percent_soft, percent_algae }).toEqual({
      percent_hard: 50,
      percent_soft: 1,
      percent_algae: 1,
    })
  })

  test('colony counts saved as text by older versions are saved back as numbers', async () => {
    const { user, dexiePerUserDataInstance } = await renderBleachingRecord({
      updateRecordData: (data) => ({
        ...data,
        obs_colonies_bleached: data.obs_colonies_bleached.map(countsAsText),
      }),
    })

    await changeDepth(user)

    const savedRecord = await saveAndGetRecord({ user, dexiePerUserDataInstance })
    const untouchedObservation = savedRecord.data.obs_colonies_bleached[1]

    expect(untouchedObservation).toMatchObject({
      count_normal: 1,
      count_pale: 1,
      count_20: 1,
      count_50: 1,
      count_80: 1,
      count_100: 1,
      count_dead: 1,
    })
  })

  test('a new percent cover row saves empty percentages as null', async () => {
    const { user, dexiePerUserDataInstance } = await renderBleachingRecord()

    await user.click(screen.getAllByTestId('add-observation-row')[1])

    const savedRecord = await saveAndGetRecord({ user, dexiePerUserDataInstance })
    const { percent_hard, percent_soft, percent_algae } =
      savedRecord.data.obs_quadrat_benthic_percent[3]

    expect({ percent_hard, percent_soft, percent_algae }).toEqual({
      percent_hard: null,
      percent_soft: null,
      percent_algae: null,
    })
  })
})
