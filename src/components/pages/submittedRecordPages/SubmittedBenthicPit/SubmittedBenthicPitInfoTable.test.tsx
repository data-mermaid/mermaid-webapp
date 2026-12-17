import React from 'react'
import { expect, test } from 'vitest'

import mockMermaidData from '../../../../testUtilities/mockMermaidData'
import {
  renderAuthenticatedOnline,
  screen,
} from '../../../../testUtilities/testingLibraryWithHelpers'
import SubmittedBenthicPitInfoTable from './SubmittedBenthicPitInfoTable'

const submittedRecord = {
  id: '1',
  include_bleaching: false,
  interval_size: 1,
  interval_start: 1,
  sample_event: { site: '1', management: '1', sample_date: '2026-12-01' },
  benthic_transect: { number: 1, len_surveyed: 50 },
}

test('hides Include bleaching observations from a user without the pitlit_bleaching feature', () => {
  renderAuthenticatedOnline(
    <SubmittedBenthicPitInfoTable
      choices={mockMermaidData.choices}
      sites={[]}
      managementRegimes={[]}
      submittedRecord={submittedRecord}
    />,
  )

  expect(
    screen.getByText('sample_units.transect_length_surveyed (measurements.meter_short)'),
  ).toBeInTheDocument()
  expect(screen.queryByText('observations.include_bleaching')).not.toBeInTheDocument()
})
