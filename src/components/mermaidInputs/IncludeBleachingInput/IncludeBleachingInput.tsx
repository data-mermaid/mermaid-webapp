import React, { useRef, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'

import { links } from '../../../link_constants'
import {
  countBleachedStatuses,
  INCLUDE_BLEACHING_NO,
  INCLUDE_BLEACHING_YES,
} from '../../../library/bleachingStatus'
import { HelperTextLink } from '../../generic/links'
import getValidationPropertiesForInput, {
  type RowValidations,
} from '../../pages/collectRecordFormPages/getValidationPropertiesForInput'
import InputSelectWithLabelAndValidation from '../InputSelectWithLabelAndValidation'
import TurnOffBleachingModal from './TurnOffBleachingModal'
import { useBleachingWalkthrough } from './useBleachingWalkthrough'

const INCLUDE_BLEACHING_VALIDATION_PATH = 'data.include_bleaching'

type Observations = Parameters<typeof countBleachedStatuses>[0]
type ObservationsAction =
  | { type: 'fillBleachingStatuses'; payload: { coralAttributeIds: Set<string> } }
  | { type: 'clearBleachingStatuses' }
type ValidationIgnoreHandler = (args: { validationPath: string; validationId: string }) => void

interface IncludeBleachingInputProps {
  areValidationsShowing: boolean
  coralAttributeIds: Set<string>
  formik: {
    values: { include_bleaching: string }
    handleBlur: (event: React.FocusEvent<HTMLElement>) => void
    setFieldValue: (field: string, value: unknown) => void
  }
  ignoreNonObservationFieldValidations: ValidationIgnoreHandler
  markBleachingValidationsStale: () => void
  observationsReducer: [Observations, (action: ObservationsAction) => void]
  unignoreNonObservationFieldValidations: ValidationIgnoreHandler
  validationsApiData?: { include_bleaching?: RowValidations }
}

const IncludeBleachingInput = ({
  areValidationsShowing,
  coralAttributeIds,
  formik,
  ignoreNonObservationFieldValidations,
  markBleachingValidationsStale,
  observationsReducer,
  unignoreNonObservationFieldValidations,
  validationsApiData,
}: IncludeBleachingInputProps) => {
  const { t } = useTranslation()
  const [observationsState, observationsDispatch] = observationsReducer
  const [isTurnOffModalOpen, setIsTurnOffModalOpen] = useState(false)
  const selectRef = useRef<HTMLSelectElement>(null)
  const bleachedStatusCount = countBleachedStatuses(observationsState)
  const { handleIncludeBleachingSwitch, endWalkthrough } = useBleachingWalkthrough(
    formik.values.include_bleaching,
  )

  const validationProperties = getValidationPropertiesForInput(
    validationsApiData?.include_bleaching,
    areValidationsShowing,
  )

  // Statuses change here, on the diver's switch, and never in response to the form's value:
  // formik holds the default No until a record's values arrive, and clearing on that would wipe
  // its saved statuses.
  const switchIncludeBleaching = (newValue: string) => {
    formik.setFieldValue('include_bleaching', newValue)
    observationsDispatch(
      newValue === INCLUDE_BLEACHING_YES
        ? { type: 'fillBleachingStatuses', payload: { coralAttributeIds } }
        : { type: 'clearBleachingStatuses' },
    )
    markBleachingValidationsStale()
    handleIncludeBleachingSwitch(newValue)
  }

  // Formik stays at Yes until the diver confirms, so the select doesn't move behind the modal.
  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newValue = event.target.value

    if (newValue === INCLUDE_BLEACHING_NO && bleachedStatusCount > 0) {
      // driver.js blocks clicks outside its popover, so the walkthrough must close before the
      // turn-off confirmation can be used.
      endWalkthrough()
      setIsTurnOffModalOpen(true)

      return
    }

    switchIncludeBleaching(newValue)
  }

  const closeTurnOffModal = () => {
    setIsTurnOffModalOpen(false)
    selectRef.current?.focus()
  }

  const confirmTurnOff = () => {
    switchIncludeBleaching(INCLUDE_BLEACHING_NO)
    closeTurnOffModal()
  }

  return (
    <>
      <InputSelectWithLabelAndValidation
        ref={selectRef}
        label={t('observations.include_bleaching')}
        required={true}
        id="include_bleaching"
        testId="include-bleaching"
        options={[
          { value: INCLUDE_BLEACHING_YES, label: t('yes') },
          { value: INCLUDE_BLEACHING_NO, label: t('no') },
        ]}
        isEmptyOptionShown={false}
        validationPath={INCLUDE_BLEACHING_VALIDATION_PATH}
        ignoreNonObservationFieldValidations={ignoreNonObservationFieldValidations}
        unignoreNonObservationFieldValidations={unignoreNonObservationFieldValidations}
        {...validationProperties}
        onBlur={formik.handleBlur}
        value={formik.values.include_bleaching}
        onChange={handleChange}
        helperText={
          <Trans
            i18nKey="observations.include_bleaching_info"
            components={{
              br: <br />,
              protocolLink: (
                <HelperTextLink
                  href={links.bleachingProtocol}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              ),
              gcrmnLink: (
                <HelperTextLink
                  href={links.bleachingGcrmnSummary}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              ),
            }}
          />
        }
      />
      <TurnOffBleachingModal
        bleachedStatusCount={bleachedStatusCount}
        isOpen={isTurnOffModalOpen}
        onConfirm={confirmTurnOff}
        onDismiss={closeTurnOffModal}
      />
    </>
  )
}

export default IncludeBleachingInput
