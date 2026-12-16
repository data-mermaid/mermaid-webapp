import { describe, expect, test } from 'vitest'
import '@testing-library/jest-dom'
import React from 'react'

import {
  screen,
  renderAuthenticatedOffline,
  waitFor,
  within,
} from '../../../../testUtilities/testingLibraryWithHelpers'
import { getMockDexieInstancesAllSuccess } from '../../../../testUtilities/mockDexie'
import { initiallyHydrateOfflineStorageWithMockData } from '../../../../testUtilities/initiallyHydrateOfflineStorageWithMockData'
import App from '../../../App'

const ACROPORA_ID = 'acropora-0000-0000-0000-000000000000'

const renderBenthicPitRecord = async () => {
  const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

  await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

  const { user } = renderAuthenticatedOffline(
    <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
    {
      initialEntries: ['/projects/5/collecting/benthicpit/50'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    },
  )

  return { user, dexiePerUserDataInstance }
}

const chooseBenthicAttribute = async (user, rowIndex, searchText, optionName) => {
  const attributeInput = screen.getAllByTestId('observation-benthic-attribute-input')[rowIndex]

  await user.clear(attributeInput)
  await user.type(attributeInput, searchText)
  await user.selectOptions(
    screen.getAllByRole('listbox')[rowIndex],
    screen.getByRole('option', { name: optionName }),
  )
}

describe('Benthic PIT bleaching', () => {
  test('Yes shows the Bleaching column, coral rows take a status and the record saves it', async () => {
    const { user, dexiePerUserDataInstance } = await renderBenthicPitRecord()

    const includeBleachingSelect = await screen.findByTestId('include-bleaching-select')

    expect(includeBleachingSelect).toHaveDisplayValue('no')
    expect(screen.queryByTestId('bleaching-status-select')).not.toBeInTheDocument()

    await user.selectOptions(includeBleachingSelect, 'true')

    // The three existing rows are Dead Coral with Algae, which is not coral
    const bleachingSelects = await screen.findAllByTestId('bleaching-status-select')

    expect(bleachingSelects).toHaveLength(3)
    bleachingSelects.forEach((select) => {
      expect(select).toBeDisabled()
      expect(select).toHaveDisplayValue('bleaching_status.na')
    })

    await user.click(screen.getByTestId('add-observation-row'))
    await chooseBenthicAttribute(user, 3, 'acro', 'Acropora')

    const newRowBleachingSelect = screen.getAllByTestId('bleaching-status-select')[3]

    expect(newRowBleachingSelect).toBeEnabled()
    expect(newRowBleachingSelect).toHaveDisplayValue('bleaching_status.normal')

    await user.selectOptions(newRowBleachingSelect, '1')
    expect(newRowBleachingSelect).toHaveDisplayValue('bleaching_status.pale')
    expect(screen.getByRole('row', { name: '% bleaching_status.pale 100.0' })).toBeInTheDocument()

    // Changing the attribute away from coral drops the status; back to coral restores Normal
    await chooseBenthicAttribute(user, 3, 'dead', 'Dead Coral with Algae')
    expect(screen.getAllByTestId('bleaching-status-select')[3]).toBeDisabled()
    await chooseBenthicAttribute(user, 3, 'acro', 'Acropora')
    expect(screen.getAllByTestId('bleaching-status-select')[3]).toHaveDisplayValue(
      'bleaching_status.normal',
    )

    await user.selectOptions(screen.getAllByTestId('bleaching-status-select')[3], '3')
    await user.click(screen.getByTestId('save-button'))
    expect(await screen.findByTestId('saved-button'))

    const savedRecord = (await dexiePerUserDataInstance.collect_records.toArray()).find(
      (record) => record.id === '50',
    )

    expect(savedRecord.data.include_bleaching).toBe(true)
    expect(
      savedRecord.data.obs_benthic_pits.map(({ bleaching_status }) => bleaching_status ?? null),
    ).toEqual([null, null, null, 3])
  })

  test('No asks first when a row is bleached: Cancel keeps Yes and the statuses, confirming clears every status', async () => {
    const { user, dexiePerUserDataInstance } = await renderBenthicPitRecord()

    await user.selectOptions(await screen.findByTestId('include-bleaching-select'), 'true')
    await user.click(screen.getByTestId('add-observation-row'))
    await chooseBenthicAttribute(user, 3, 'acro', 'Acropora')
    await user.selectOptions(screen.getAllByTestId('bleaching-status-select')[3], '1')

    await user.selectOptions(screen.getByTestId('include-bleaching-select'), 'false')

    const modal = await screen.findByTestId('turn-off-bleaching-modal')

    expect(within(modal).getByText('observations.turn_off_bleaching_body')).toBeInTheDocument()
    expect(screen.getByTestId('include-bleaching-select')).toHaveDisplayValue('yes')

    await user.click(within(modal).getByRole('button', { name: 'buttons.cancel' }))

    expect(screen.queryByTestId('turn-off-bleaching-modal')).not.toBeInTheDocument()
    expect(screen.getByTestId('include-bleaching-select')).toHaveDisplayValue('yes')
    expect(screen.getByTestId('include-bleaching-select')).toHaveFocus()
    expect(screen.getAllByTestId('bleaching-status-select')[3]).toHaveDisplayValue(
      'bleaching_status.pale',
    )

    await user.selectOptions(screen.getByTestId('include-bleaching-select'), 'false')
    await user.click(await screen.findByTestId('turn-off-bleaching-confirm'))

    await waitFor(() =>
      expect(screen.queryByTestId('bleaching-status-select')).not.toBeInTheDocument(),
    )
    expect(screen.queryByTestId('turn-off-bleaching-modal')).not.toBeInTheDocument()
    expect(screen.getByTestId('include-bleaching-select')).toHaveDisplayValue('no')

    await user.click(screen.getByTestId('save-button'))
    expect(await screen.findByTestId('saved-button'))

    const savedRecord = (await dexiePerUserDataInstance.collect_records.toArray()).find(
      (record) => record.id === '50',
    )

    expect(savedRecord.data.include_bleaching).toBe(false)
    expect(savedRecord.data.obs_benthic_pits[3].bleaching_status).toBeNull()
  })

  test('an attribute proposed offline under a coral attribute takes a status', async () => {
    const { user, dexiePerUserDataInstance } = await renderBenthicPitRecord()

    await user.selectOptions(await screen.findByTestId('include-bleaching-select'), 'true')

    const firstAttributeInput = screen.getAllByTestId('observation-benthic-attribute-input')[0]

    await user.clear(firstAttributeInput)
    await user.type(firstAttributeInput, 'supercalifragilistic')
    await user.click(await screen.findByTestId('propose-new-benthic-attribute-button'))

    const modal = screen.getByTestId('attribute-proposal-modal')

    await user.type(await within(modal).findByTestId('attribute-label'), 'acro')
    await user.selectOptions(
      within(modal).getByRole('listbox'),
      within(modal).getByRole('option', { name: 'Acropora' }),
    )
    await user.type(within(modal).getByTestId('new-attribute-name'), 'unicorn')
    await user.click(within(modal).getByTestId('next-form-page'))
    await user.click(await within(modal).findByTestId('submit-proposal-button'))
    await waitFor(() =>
      expect(screen.queryByTestId('attribute-proposal-modal')).not.toBeInTheDocument(),
    )

    const proposedAttribute = (await dexiePerUserDataInstance.benthic_attributes.toArray()).find(
      ({ name }) => name === 'unicorn',
    )

    expect(proposedAttribute.top_level_category).toBe('hard-coral-category-0000-0000-000000000000')

    const firstRowBleachingSelect = screen.getAllByTestId('bleaching-status-select')[0]

    await waitFor(() => expect(firstRowBleachingSelect).toBeEnabled())
    expect(screen.getAllByTestId('bleaching-status-select')[0]).toHaveDisplayValue(
      'bleaching_status.normal',
    )
  })

  test('Tab from the last Bleaching cell adds a coral row at Normal', async () => {
    const { user } = await renderBenthicPitRecord()

    await user.selectOptions(await screen.findByTestId('include-bleaching-select'), 'true')
    await user.click(screen.getByTestId('add-observation-row'))
    await chooseBenthicAttribute(user, 3, 'acro', 'Acropora')

    const lastBleachingSelect = screen.getAllByTestId('bleaching-status-select')[3]

    await user.selectOptions(lastBleachingSelect, '1')
    lastBleachingSelect.focus()
    await user.tab()

    const bleachingSelects = screen.getAllByTestId('bleaching-status-select')

    expect(bleachingSelects).toHaveLength(5)
    expect(bleachingSelects[3]).toHaveDisplayValue('bleaching_status.pale')
    expect(bleachingSelects[4]).toHaveDisplayValue('bleaching_status.normal')
  })

  test('an account from before the bleaching release is walked from the field to the Bleaching column, once', async () => {
    const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

    await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

    const storedUser = await dexieCurrentUserInstance.currentUser.toCollection().first()

    await dexieCurrentUserInstance.currentUser.put({
      ...storedUser,
      user: { ...storedUser.user, created_on: '2026-01-01T00:00:00Z' },
    })

    const renderOptions = {
      initialEntries: ['/projects/5/collecting/benthicpit/50'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    }
    const { user, render } = renderAuthenticatedOffline(
      <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
      renderOptions,
    )

    expect(
      await screen.findByText('bleaching_walkthrough.field_title', {}, { timeout: 3000 }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'bleaching_walkthrough.got_it' }))
    expect(screen.queryByText('bleaching_walkthrough.field_title')).not.toBeInTheDocument()

    await user.selectOptions(screen.getByTestId('include-bleaching-select'), 'true')

    expect(await screen.findByText('bleaching_walkthrough.column_title')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'release_announcements.bleaching.guide_label' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'buttons.done' }))
    expect(screen.queryByText('bleaching_walkthrough.column_title')).not.toBeInTheDocument()

    render.unmount()
    renderAuthenticatedOffline(
      <App dexieCurrentUserInstance={dexieCurrentUserInstance} />,
      renderOptions,
    )
    expect(await screen.findByTestId('include-bleaching-select')).toBeInTheDocument()
    // The walkthrough starts half a second after the record opens, so wait past that.
    await new Promise((resolve) => setTimeout(resolve, 1000))

    expect(screen.queryByText('bleaching_walkthrough.field_title')).not.toBeInTheDocument()
  })

  test('a record saved with bleaching reopens at Yes with its statuses, including on a coral attribute another user proposed', async () => {
    const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

    await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)

    const acropora = await dexiePerUserDataInstance.benthic_attributes.get(ACROPORA_ID)

    // Status 10 from another profile: left out of the attribute picker, still coral
    await dexiePerUserDataInstance.benthic_attributes.put({
      ...acropora,
      id: 'proposed-by-another-user',
      name: 'Acropora proposed by another user',
      parent: ACROPORA_ID,
      status: 10,
      created_by: 'another-profile',
    })

    const record = await dexiePerUserDataInstance.collect_records.get('50')

    await dexiePerUserDataInstance.collect_records.put({
      ...record,
      data: {
        ...record.data,
        include_bleaching: true,
        obs_benthic_pits: [
          ...record.data.obs_benthic_pits,
          { id: '4', interval: '6', attribute: ACROPORA_ID, growth_form: '', bleaching_status: 2 },
          {
            id: '5',
            interval: '7',
            attribute: ACROPORA_ID,
            growth_form: '',
            bleaching_status: null,
          },
          {
            id: '6',
            interval: '8',
            attribute: 'proposed-by-another-user',
            growth_form: '',
            bleaching_status: 1,
          },
        ],
      },
    })

    renderAuthenticatedOffline(<App dexieCurrentUserInstance={dexieCurrentUserInstance} />, {
      initialEntries: ['/projects/5/collecting/benthicpit/50'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    })

    expect(await screen.findByTestId('include-bleaching-select')).toHaveDisplayValue('yes')

    const bleachingSelects = await screen.findAllByTestId('bleaching-status-select')

    expect(bleachingSelects[0]).toHaveDisplayValue('bleaching_status.na')
    expect(bleachingSelects[3]).toHaveDisplayValue('bleaching_status.partially_bleached')
    // Reopening must not fill a coral row's Not recorded with Normal
    expect(bleachingSelects[4]).toHaveDisplayValue('bleaching_status.not_recorded')
    expect(bleachingSelects[5]).toBeEnabled()
    expect(bleachingSelects[5]).toHaveDisplayValue('bleaching_status.pale')
  })

  test('hides Include bleaching observations from a user without the pitlit_bleaching feature', async () => {
    const { dexiePerUserDataInstance, dexieCurrentUserInstance } = getMockDexieInstancesAllSuccess()

    await initiallyHydrateOfflineStorageWithMockData(dexiePerUserDataInstance)
    await dexieCurrentUserInstance.currentUser.update(
      'enforceOnlyOneRecordEverStoredAndOverwritten',
      { 'user.optional_features': [] },
    )

    renderAuthenticatedOffline(<App dexieCurrentUserInstance={dexieCurrentUserInstance} />, {
      initialEntries: ['/projects/5/collecting/benthicpit/50'],
      dexiePerUserDataInstance,
      dexieCurrentUserInstance,
    })

    expect(await screen.findAllByTestId('observation-benthic-attribute-input')).not.toHaveLength(0)
    expect(screen.queryByTestId('include-bleaching-select')).not.toBeInTheDocument()
  })
})
