import React from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { styled } from 'styled-components'

import { getBleachingStatusOptions } from '../../../../library/bleachingStatus'
import { Select } from '../../../generic/form'
import { Td } from '../../../generic/Table/table'

// A select is as wide as its longest option, so the one-option N/A select is narrower than a status
// select. Sizing both to the longest status keeps the column width steady as coral rows come and go.
const StatusSelect = styled(Select)`
  min-width: calc(${(props) => props.$longestLabelLength}ch + 2rem);
`

const BleachingStatusCell = ({ bleachingStatus, cellMarkProps, isCoral, onChange, onKeyDown }) => {
  const { t } = useTranslation()
  const statusOptions = getBleachingStatusOptions(t)
  const longestLabelLength = Math.max(...statusOptions.map(({ label }) => label.length))

  return (
    <Td {...cellMarkProps} $align="right">
      {isCoral ? (
        <StatusSelect
          $longestLabelLength={longestLabelLength}
          aria-labelledby="bleaching-label"
          data-testid="bleaching-status-select"
          value={bleachingStatus ?? ''}
          onChange={onChange}
          onKeyDown={onKeyDown}
        >
          {statusOptions.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </StatusSelect>
      ) : (
        <StatusSelect
          $longestLabelLength={longestLabelLength}
          aria-labelledby="bleaching-label"
          data-testid="bleaching-status-select"
          disabled
        >
          <option>{t('bleaching_status.na')}</option>
        </StatusSelect>
      )}
    </Td>
  )
}

BleachingStatusCell.propTypes = {
  bleachingStatus: PropTypes.number,
  cellMarkProps: PropTypes.shape({ 'data-validation-mark': PropTypes.string }).isRequired,
  isCoral: PropTypes.bool.isRequired,
  onChange: PropTypes.func.isRequired,
  onKeyDown: PropTypes.func.isRequired,
}

export default BleachingStatusCell
