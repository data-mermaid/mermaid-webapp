import React from 'react'
import { styled } from 'styled-components'
import { useTranslation } from 'react-i18next'
import theme from '../../../../theme'
import { HelperTextLink } from '../../../generic/links'
import imageClassificationLinks from '../../../../link_constants'
import { CLASSIFIER_CREATED_ON } from '../imageClassificationConstants'

const ClassifierInfoContainer = styled.div`
  display: grid;
  gap: ${theme.spacing.xsmall};
  justify-items: start;
`

// Describes the AI model that classifies photos, for the review window's info button.
const ClassifierInfo = () => {
  const { t } = useTranslation()

  return (
    <ClassifierInfoContainer>
      <strong>{t('image_classification.classifier_info.model_name')}</strong>
      <div>
        {t('image_classification.classifier_info.created', {
          date: new Date(CLASSIFIER_CREATED_ON),
        })}
      </div>
      <div>{t('image_classification.classifier_info.description')}</div>
      <HelperTextLink
        href={imageClassificationLinks.modelExplainedDoc}
        target="_blank"
        rel="noopener noreferrer"
        color={theme.color.white}
      >
        {t('image_classification.classifier_info.learn_more')}
      </HelperTextLink>
    </ClassifierInfoContainer>
  )
}

export default ClassifierInfo
