import React, { ReactNode } from 'react'
import { styled } from 'styled-components'
import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import theme from '../../../theme'
import ValidationMessage, { EditedNote } from '../../generic/ValidationMessage/ValidationMessage'
import ValidationMessageGroup from '../../generic/ValidationMessage/ValidationMessageGroup'
import { fieldDisclosureKey } from '../../generic/ValidationMessage/ValidationDisclosure'
import { getValidationMessage } from '../../../library/validationMessageHelpers'
import ResolveDuplicateSiteButtonAndModal from '../../ResolveDuplicateSiteButtonAndModal/ResolveDuplicateSiteButtonAndModal'
import ResolveDuplicateMRButtonAndModal from '../../ResolveDuplicateMRButtonAndModal/ResolveDuplicateMRButtonAndModal'
import InputIgnoreValidationWarningCheckboxWithLabel from '../InputIgnoreValidationWarningCheckboxWithLabel'
import type { InputValidationProperties } from '../../pages/collectRecordFormPages/getValidationPropertiesForInput'

const ValidationWrapper = styled('div').attrs({
  className: 'validationWrapper', // Used to override styles in GFCR forms
})`
  padding-left: ${theme.spacing.small};
  display: flex;
  align-items: flex-start;
`

// Takes the width the field has rather than shrinking to its content, so a long message wraps.
const MessageList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${theme.spacing.xsmall};
  flex: 1;
  min-width: 0;
`

const SHOWN_STATUSES = ['error', 'warning', 'ignore'] as const

type ShownStatus = (typeof SHOWN_STATUSES)[number]

type FieldValidationMessage = NonNullable<InputValidationProperties['validationMessages']>[number]

type ShownMessage = FieldValidationMessage & { status: ShownStatus }

const isShownStatus = (status: string | undefined): status is ShownStatus =>
  (SHOWN_STATUSES as readonly string[]).includes(status)

const RESOLVE_MODALS: Record<
  string,
  typeof ResolveDuplicateSiteButtonAndModal | typeof ResolveDuplicateMRButtonAndModal
> = {
  not_unique_site: ResolveDuplicateSiteButtonAndModal,
  similar_name: ResolveDuplicateMRButtonAndModal,
}

export type FieldValidationIgnoreHandler = (args: {
  validationPath: string
  validationId: string
}) => void

export type DuplicateWarningResolver = (value: string, options: unknown[]) => void

interface InputValidationInfoProps extends InputValidationProperties {
  additionalText?: ReactNode
  currentSelectValue?: string
  ignoreNonObservationFieldValidations?: FieldValidationIgnoreHandler
  testId?: string
  unignoreNonObservationFieldValidations?: FieldValidationIgnoreHandler
  updateValueAndResetValidationForDuplicateWarning?: DuplicateWarningResolver
  validationPath?: string
}

const InputValidationInfo = ({
  ignoreNonObservationFieldValidations = () => {},
  unignoreNonObservationFieldValidations = () => {},
  validationPath = undefined,
  validationMessages = [],
  validationType = undefined,
  currentSelectValue = undefined,
  updateValueAndResetValidationForDuplicateWarning = () => {},
  additionalText = null,
  testId = undefined,
}: InputValidationInfoProps) => {
  const { projectId } = useParams()
  const { t } = useTranslation()
  // Collect record messages carry their own status. Other forms (management regimes, GFCR) pass
  // messages without one, which take the field's type.
  const messages = validationMessages
    .map((message) => ({ ...message, status: message.status ?? validationType }))
    .filter((message): message is ShownMessage => isShownStatus(message.status))
  const isEdited = messages.some(({ isStale }) => isStale)

  // Each warning has its own control: a Resolve button for a duplicate site or management
  // regime, otherwise an Ignore box. Once ignored, a duplicate gets the box too, to untick.
  const getAction = (message: ShownMessage) => {
    if (message.status === 'error') {
      return null
    }

    const isIgnored = message.status === 'ignore'
    const ignore = () =>
      ignoreNonObservationFieldValidations({ validationPath, validationId: message.id })
    const unignore = () =>
      unignoreNonObservationFieldValidations({ validationPath, validationId: message.id })
    const ResolveModal = RESOLVE_MODALS[message.code]

    if (ResolveModal && !isIgnored) {
      return (
        <ResolveModal
          currentSelectValue={currentSelectValue}
          validationMessages={[message]}
          updateValueAndResetValidationForDuplicateWarning={
            updateValueAndResetValidationForDuplicateWarning
          }
          ignoreNonObservationFieldValidations={ignore}
        />
      )
    }

    return (
      <InputIgnoreValidationWarningCheckboxWithLabel
        onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
          event.target.checked ? ignore() : unignore()
        }
        checked={isIgnored}
      />
    )
  }

  return (
    <ValidationWrapper data-testid={testId}>
      {messages.length ? (
        <MessageList>
          <ValidationMessageGroup
            disclosureKey={validationPath ? fieldDisclosureKey(validationPath) : undefined}
            messages={messages}
          >
            {messages.map((message) => (
              <ValidationMessage
                key={message.id}
                status={message.status}
                isStale={message.isStale}
                className={`${message.status}-indicator`}
                action={getAction(message)}
              >
                <p>{getValidationMessage(message, projectId)}</p>
              </ValidationMessage>
            ))}
          </ValidationMessageGroup>
          {isEdited ? <EditedNote>{t('validations.edited_revalidate')}</EditedNote> : null}
        </MessageList>
      ) : null}
      {additionalText}
      {validationType === 'ok' ? (
        <span aria-label={t('validations.passed')} data-testid="passed-validation-indicator">
          &nbsp;
        </span>
      ) : null}
    </ValidationWrapper>
  )
}

export default InputValidationInfo
