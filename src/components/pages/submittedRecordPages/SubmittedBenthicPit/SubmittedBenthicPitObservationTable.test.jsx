import React from 'react'
import { expect, test } from 'vitest'

import { getBenthicOptions } from '../../../../library/getOptions'
import mockMermaidData from '../../../../testUtilities/mockMermaidData'
import {
  renderUnauthenticatedOffline,
  screen,
} from '../../../../testUtilities/testingLibraryWithHelpers'
import SubmittedBenthicPitObservationTable from './SubmittedBenthicPitObservationTable'

const ACROPORA_ID = 'acropora-0000-0000-0000-000000000000'
const DEAD_CORAL_WITH_ALGAE_ID = 'fcf25ee3-701b-4d15-9a17-71f40406db4c'

const submittedRecord = {
  id: '1',
  include_bleaching: true,
  obs_benthic_pits: [
    { id: '1', interval: 1, attribute: ACROPORA_ID, growth_form: '', bleaching_status: 1 },
    { id: '2', interval: 2, attribute: ACROPORA_ID, growth_form: '', bleaching_status: null },
    {
      id: '3',
      interval: 3,
      attribute: DEAD_CORAL_WITH_ALGAE_ID,
      growth_form: '',
      bleaching_status: null,
    },
  ],
}

const benthicAttributeOptions = getBenthicOptions(mockMermaidData.benthic_attributes)

test('shows each bleaching status and the Bleaching summary when the record includes bleaching', () => {
  renderUnauthenticatedOffline(
    <SubmittedBenthicPitObservationTable
      benthicAttributeOptions={benthicAttributeOptions}
      choices={mockMermaidData.choices}
      submittedRecord={submittedRecord}
    />,
  )

  expect(screen.getByRole('columnheader', { name: 'observations.bleaching' })).toBeInTheDocument()
  expect(
    screen.getByRole('row', { name: '1 1 Acropora bleaching_status.pale' }),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('row', { name: '2 2 Acropora bleaching_status.not_recorded' }),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('row', { name: '3 3 Dead Coral with Algae bleaching_status.na' }),
  ).toBeInTheDocument()
  expect(screen.getByText('observations.bleaching_summary_heading')).toBeInTheDocument()
})

test('shows no bleaching when the record does not include it', () => {
  renderUnauthenticatedOffline(
    <SubmittedBenthicPitObservationTable
      benthicAttributeOptions={benthicAttributeOptions}
      choices={mockMermaidData.choices}
      submittedRecord={{ ...submittedRecord, include_bleaching: false }}
    />,
  )

  expect(
    screen.queryByRole('columnheader', { name: 'observations.bleaching' }),
  ).not.toBeInTheDocument()
  expect(screen.queryByText('observations.bleaching_summary_heading')).not.toBeInTheDocument()
})
