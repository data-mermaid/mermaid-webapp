import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  choicesPropType,
  benthicPitRecordPropType,
} from '../../../../App/mermaidData/mermaidDataProptypes'
import { inputOptionsPropTypes } from '../../../../library/miscPropTypes'
import { SubmittedObservationStickyTable, Tr, Td } from '../../../generic/Table/table'
import { TheadItem, FormSubTitle, UnderTableRow } from '../SubmittedFormPage.styles'
import { InputWrapper } from '../../../generic/form'
import { StyledOverflowWrapper } from '../../collectRecordFormPages/CollectingFormPage.Styles'
import { getObjectById } from '../../../../library/getObjectById'
import { getOptions } from '../../../../library/getOptions'
import BenthicPitLitObservationSummaryStats from '../../../BenthicPitLitObservationSummaryStats'
import {
  getBleachingStatusLabel,
  getCoralAttributeIdsByType,
} from '../../../../library/bleachingStatus'

const SubmittedBenthicPitObservationTable = ({
  benthicAttributeOptions,
  choices,
  submittedRecord = undefined,
}) => {
  const { t } = useTranslation()
  const { include_bleaching: includeBleaching, obs_benthic_pits } = submittedRecord
  const growthFormOptions = getOptions(choices.growthforms.data)
  const coralAttributeIdsByType = useMemo(
    () => getCoralAttributeIdsByType(benthicAttributeOptions),
    [benthicAttributeOptions],
  )
  const coralAttributeIds = useMemo(
    () => new Set([...coralAttributeIdsByType.hardCoral, ...coralAttributeIdsByType.softCoral]),
    [coralAttributeIdsByType],
  )

  const observationsBenthicPit = obs_benthic_pits.map((item, index) => (
    <Tr key={item.id}>
      <Td $align="center">{index + 1}</Td>
      <Td $align="left">{item.interval}</Td>
      <Td $align="right">{getObjectById(benthicAttributeOptions, item.attribute)?.label}</Td>
      <Td $align="right">{getObjectById(growthFormOptions, item.growth_form)?.label}</Td>
      {includeBleaching ? (
        <Td $align="right">
          {getBleachingStatusLabel(t, item.bleaching_status, coralAttributeIds.has(item.attribute))}
        </Td>
      ) : null}
    </Tr>
  ))

  return (
    <InputWrapper>
      <FormSubTitle id="table-label">{t('observations.observations')}</FormSubTitle>
      <StyledOverflowWrapper>
        <SubmittedObservationStickyTable>
          <thead>
            <Tr>
              <TheadItem> </TheadItem>
              <TheadItem $align="left">{t('observations.interval')}</TheadItem>
              <TheadItem $align="right">{t('benthic_observations.benthic_attribute')}</TheadItem>
              <TheadItem $align="right">{t('observations.growth_form')}</TheadItem>
              {includeBleaching ? (
                <TheadItem $align="right">{t('observations.bleaching')}</TheadItem>
              ) : null}
            </Tr>
          </thead>
          <tbody>{observationsBenthicPit}</tbody>
        </SubmittedObservationStickyTable>
      </StyledOverflowWrapper>
      <UnderTableRow>
        <BenthicPitLitObservationSummaryStats
          benthicAttributeSelectOptions={benthicAttributeOptions}
          coralAttributeIdsByType={coralAttributeIdsByType}
          includeBleaching={includeBleaching}
          observations={obs_benthic_pits}
          recordType={'pit'}
        />
      </UnderTableRow>
    </InputWrapper>
  )
}

SubmittedBenthicPitObservationTable.propTypes = {
  choices: choicesPropType.isRequired,
  benthicAttributeOptions: inputOptionsPropTypes.isRequired,
  submittedRecord: benthicPitRecordPropType,
}

export default SubmittedBenthicPitObservationTable
