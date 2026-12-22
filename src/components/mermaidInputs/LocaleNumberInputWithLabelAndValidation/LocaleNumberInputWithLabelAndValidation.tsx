import React from 'react'
import InputWithLabelAndValidation from '../InputWithLabelAndValidation'
import LocaleNumberInput, {
  type LocaleNumberInputProps,
} from '../LocaleNumberInput/LocaleNumberInput'
import { parseApiNumber } from '../../../library/numbers/parseApiNumber'
import type { InputValidationProperties } from '../../pages/collectRecordFormPages/getValidationPropertiesForInput'

// Only the parts of formik this field uses, so forms that type a narrower formik can pass theirs.
interface FormikFieldAccess {
  values: Record<string, unknown>
  setFieldValue: (field: string, value: number | null) => unknown
  handleBlur: (event: React.FocusEvent<HTMLInputElement>) => void
}

type ValidationIgnoreHandler = (args: { validationPath: string; validationId: string }) => void

interface LocaleNumberInputWithLabelAndValidationProps extends InputValidationProperties {
  formik: FormikFieldAccess
  /** Also the formik field name. */
  id: string
  label: React.ReactNode
  required?: boolean
  testId?: string
  unit?: string
  helperText?: React.ReactNode
  decimalPlaces?: number
  /** Groups thousands with the locale's separator. Turn off for whole-number fields. */
  withThousandSeparator?: boolean
  validationPath: string
  markFieldValidationsStale: (args: { validationPath: string }) => void
  ignoreNonObservationFieldValidations?: ValidationIgnoreHandler
  unignoreNonObservationFieldValidations?: ValidationIgnoreHandler
  renderItemAboveInput?: React.ReactNode
  isInputDisabled?: boolean
  /** Replaces the default handler, which stores the value and marks the validations stale. */
  onChange?: (value: number | null) => void
}

const LocaleNumberInputWithLabelAndValidation = ({
  formik,
  id,
  label,
  required = false,
  testId = undefined,
  unit = undefined,
  helperText = undefined,
  decimalPlaces = undefined,
  withThousandSeparator = true,
  validationPath,
  markFieldValidationsStale,
  ignoreNonObservationFieldValidations = undefined,
  unignoreNonObservationFieldValidations = undefined,
  validationType = undefined,
  validationMessages = undefined,
  renderItemAboveInput = undefined,
  isInputDisabled = false,
  onChange = undefined,
}: LocaleNumberInputWithLabelAndValidationProps) => {
  // Values loaded from the API or from older records can be strings ('5.0'). They are parsed for
  // display only, so formik keeps the stored value until the user changes it.
  const numericValue = parseApiNumber(formik.values[id])

  const handleChange = (value: number | null) => {
    formik.setFieldValue(id, value)
    markFieldValidationsStale({ validationPath })
  }

  return (
    <InputWithLabelAndValidation
      label={label}
      required={required}
      id={id}
      testId={testId}
      unit={unit}
      helperText={helperText}
      validationPath={validationPath}
      ignoreNonObservationFieldValidations={ignoreNonObservationFieldValidations}
      unignoreNonObservationFieldValidations={unignoreNonObservationFieldValidations}
      validationType={validationType}
      validationMessages={validationMessages}
      renderItemAboveInput={renderItemAboveInput}
      isInputDisabled={isInputDisabled}
      renderInput={(inputProps: Pick<LocaleNumberInputProps, 'id'>) => (
        <LocaleNumberInput
          {...inputProps}
          name={id}
          value={numericValue}
          onChange={onChange ?? handleChange}
          onBlur={formik.handleBlur}
          decimalPlaces={decimalPlaces}
          withThousandSeparator={withThousandSeparator}
        />
      )}
    />
  )
}

export default LocaleNumberInputWithLabelAndValidation
