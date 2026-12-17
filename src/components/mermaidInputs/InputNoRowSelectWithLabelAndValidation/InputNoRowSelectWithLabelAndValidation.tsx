import React, { ComponentPropsWithRef, ReactNode, useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { styled } from 'styled-components'
import { useTranslation } from 'react-i18next'
import { getProjectIdFromLocation } from '../../../library/getProjectIdFromLocation'
import {
  IconContainer,
  Select,
  HelperText,
  InputContainer,
  LabelContainer,
  RequiredIndicator,
} from '../../generic/form'
import InputValidationInfo, {
  DuplicateWarningResolver,
  FieldValidationIgnoreHandler,
} from '../InputValidationInfo/InputValidationInfo'
import { IconButton } from '../../generic/buttons'
import { ViewLink } from '../../generic/links'
import { IconInfo, IconSites, IconMgmt } from '../../icons'
import type { InputOption } from '../../../App/mermaidData/mermaidDataTypes'
import type { InputValidationProperties } from '../../pages/collectRecordFormPages/getValidationPropertiesForInput'

// Inside the label so it follows the last word when a long label wraps. Without the base
// indicator's leading space, it reads "Label*" like the text inputs beside it.
const LabelRequiredIndicator = styled(RequiredIndicator)`
  &::after {
    content: '*';
  }
`

// Block rather than flex, so the info icon follows the last word of a label that wraps instead of
// sitting at the far edge of the label's box.
const InlineLabelContainer = styled(LabelContainer)`
  display: block;
`

interface OwnProps extends InputValidationProperties {
  displayViewLink?: boolean
  helperText?: ReactNode
  id: string
  ignoreNonObservationFieldValidations?: FieldValidationIgnoreHandler
  isEmptyOptionShown?: boolean
  label: string
  options: InputOption[]
  required: boolean
  showHelperText?: boolean
  testId?: string
  unignoreNonObservationFieldValidations?: FieldValidationIgnoreHandler
  updateValueAndResetValidationForDuplicateWarning?: DuplicateWarningResolver
  validationPath?: string
  value?: string
}

// Any other prop, including a ref, goes to the select element.
type InputNoRowSelectWithLabelAndValidationProps = OwnProps &
  Omit<ComponentPropsWithRef<'select'>, keyof OwnProps>

const InputNoRowSelectWithLabelAndValidation = ({
  label,
  id,
  required,
  options,
  helperText = undefined,
  validationMessages = [],
  ignoreNonObservationFieldValidations = undefined,
  unignoreNonObservationFieldValidations = undefined,
  validationPath = undefined,
  validationType = undefined,
  value = '',
  updateValueAndResetValidationForDuplicateWarning = () => {},
  displayViewLink = false,
  showHelperText = false,
  isEmptyOptionShown = true,
  testId = undefined,
  ...restOfProps
}: InputNoRowSelectWithLabelAndValidationProps) => {
  const [internalShowHelperText, setInternalShowHelperText] = useState<boolean>()
  const { t } = useTranslation()

  useEffect(() => {
    setInternalShowHelperText(showHelperText)
  }, [showHelperText])

  const location = useLocation()

  const projectId = getProjectIdFromLocation(location)

  const optionList = options.map((item) => (
    <option key={item.value} value={item.value}>
      {item.label}
    </option>
  ))

  const handleInfoIconClick = (event: React.MouseEvent) => {
    setInternalShowHelperText(!internalShowHelperText)

    event.stopPropagation()
  }

  const linkToSiteOrMR = `/projects/${projectId}/${
    label === 'Site' ? 'sites' : 'management-regimes'
  }/${value}`

  return (
    <>
      <InlineLabelContainer>
        <label id={`aria-label${id}`} htmlFor={id}>
          {label}
          {required ? <LabelRequiredIndicator /> : null}
        </label>
        {helperText ? (
          <IconButton type="button" onClick={handleInfoIconClick}>
            <IconInfo aria-label="info" />
          </IconButton>
        ) : null}
      </InlineLabelContainer>

      <div>
        <InputContainer>
          <Select
            aria-labelledby={`aria-label${id}`}
            aria-describedby={`aria-descp${id}`}
            id={id}
            data-testid={`${testId}-select`}
            value={value}
            {...restOfProps}
          >
            {isEmptyOptionShown ? <option value="">{`${t('choose')}...`}</option> : null}
            {optionList}
          </Select>

          {displayViewLink ? (
            // Without an href the anchor is no longer a link to assistive tech, so it needs the role.
            <ViewLink
              role={value ? undefined : 'link'}
              aria-disabled={!value}
              href={value ? linkToSiteOrMR : undefined}
            >
              <IconContainer>{label === 'Site' ? <IconSites /> : <IconMgmt />}</IconContainer>
              {t('buttons.view')}
            </ViewLink>
          ) : null}
        </InputContainer>
        {internalShowHelperText ? (
          <HelperText id={`aria-descp${id}`}>{helperText}</HelperText>
        ) : null}
      </div>
      <InputValidationInfo
        ignoreNonObservationFieldValidations={ignoreNonObservationFieldValidations}
        unignoreNonObservationFieldValidations={unignoreNonObservationFieldValidations}
        validationPath={validationPath}
        validationMessages={validationMessages}
        validationType={validationType}
        currentSelectValue={value}
        updateValueAndResetValidationForDuplicateWarning={
          updateValueAndResetValidationForDuplicateWarning
        }
      />
    </>
  )
}

export default InputNoRowSelectWithLabelAndValidation
