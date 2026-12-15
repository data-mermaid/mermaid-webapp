import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { styled } from 'styled-components'
import { Unstable_TrapFocus as FocusTrap } from '@mui/material'

import { useCurrentUser } from '../../App/CurrentUserContext'
import { useOnlineStatus } from '../../library/onlineStatusContext'
import {
  getReleaseAnnouncementToShow,
  markAnnouncementSeen,
  type ReleaseAnnouncement,
} from '../../library/releaseAnnouncements'
import theme from '../../theme'
import { ButtonPrimary, ButtonSecondary } from '../generic/buttons'
import { TextLink } from '../generic/links'
import Modal, { RightFooter } from '../generic/Modal'

const StepIndicator = styled('p')`
  margin: 0 0 ${theme.spacing.medium};
  font-size: ${theme.typography.smallFontSize};
  font-weight: bold;
`

const StepText = styled('p')`
  margin: 0 0 ${theme.spacing.medium};
`

const StepImage = styled('figure')`
  margin: 0 0 ${theme.spacing.medium};

  img {
    display: block;
    max-width: 100%;
    height: auto;
    border: 1px solid ${theme.color.tableBorderColor};
  }

  figcaption {
    margin-top: ${theme.spacing.small};
    font-size: ${theme.typography.smallFontSize};
  }
`

/**
 * Shows the newest release announcement this person hasn't seen, once, on the page it is mounted
 * on. Waits while the app is offline.
 */
const ReleaseAnnouncementModal = () => {
  const { t } = useTranslation()
  const { currentUser } = useCurrentUser()
  const { isAppOnline } = useOnlineStatus()
  const [announcement, setAnnouncement] = useState<ReleaseAnnouncement | undefined>(() =>
    getReleaseAnnouncementToShow(currentUser),
  )
  const [stepIndex, setStepIndex] = useState(0)
  const focusRootRef = useRef<HTMLDivElement>(null)
  const isOpen = !!announcement && isAppOnline

  useEffect(
    function moveFocusToEachNewStep() {
      focusRootRef.current?.focus()
    },
    [stepIndex],
  )

  if (!isOpen) {
    return null
  }

  const step = announcement.steps[stepIndex]
  const stepCount = announcement.steps.length
  const isLastStep = stepIndex === stepCount - 1

  const close = () => {
    markAnnouncementSeen(currentUser, announcement.id)
    setAnnouncement(undefined)
  }

  const mainContent = (
    <>
      <StepIndicator>
        {t('release_announcements.step_indicator', {
          current: stepIndex + 1,
          total: stepCount,
        })}
      </StepIndicator>
      <StepText>{t(step.textKey)}</StepText>
      {step.images.map(({ src, width, altKey, captionKey }) => (
        <StepImage key={src}>
          <img src={src} width={width} alt={t(altKey)} />
          {captionKey && <figcaption>{t(captionKey)}</figcaption>}
        </StepImage>
      ))}
      {isLastStep && (
        <p>
          <TextLink href={announcement.guideUrl} target="_blank" rel="noopener noreferrer">
            {t(announcement.guideLabelKey)}
          </TextLink>
        </p>
      )}
    </>
  )

  const footerContent = (
    <RightFooter>
      {stepIndex > 0 && (
        <ButtonSecondary type="button" onClick={() => setStepIndex(stepIndex - 1)}>
          {t('buttons.back')}
        </ButtonSecondary>
      )}
      {isLastStep ? (
        <ButtonPrimary type="button" onClick={close}>
          {t('buttons.close')}
        </ButtonPrimary>
      ) : (
        <>
          <ButtonSecondary type="button" onClick={close}>
            {t('buttons.close')}
          </ButtonSecondary>
          <ButtonPrimary type="button" onClick={() => setStepIndex(stepIndex + 1)}>
            {t('buttons.next_page')}
          </ButtonPrimary>
        </>
      )}
    </RightFooter>
  )

  return (
    <FocusTrap open>
      <div ref={focusRootRef} tabIndex={-1}>
        <Modal
          isOpen
          title={t(step.titleKey)}
          testId="release-announcement"
          maxWidth="72rem"
          onDismiss={close}
          mainContent={mainContent}
          footerContent={footerContent}
        />
      </div>
    </FocusTrap>
  )
}

export default ReleaseAnnouncementModal
