import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { driver } from 'driver.js'
import 'driver.js/dist/driver.css'

import type { CurrentUser } from '../../../App/mermaidData/mermaidDataTypes'
import { useCurrentUser } from '../../../App/CurrentUserContext'
import { isIncludeBleachingOn } from '../../../library/bleachingStatus'
import {
  BLEACHING_PIT_LIT_ANNOUNCEMENT,
  getIsAccountFromBeforeRelease,
} from '../../../library/releaseAnnouncements'
import { links } from '../../../link_constants'
import theme from '../../../theme'

// Gives a saved record's values time to replace the form's defaults, so the field step reads the
// record's own Include bleaching value.
const START_DELAY_MS = 500
const FIELD_SELECTOR = '[data-validation-field="include_bleaching"]'
const SELECT_ID = 'include_bleaching'
const COLUMN_SELECTOR = '#bleaching-label'

type Phase = 'off' | 'fieldStep' | 'hiddenUntilYes' | 'columnStep'

const getSeenKey = (currentUser: CurrentUser) => `bleaching-walkthrough-seen:${currentUser.id}`

/** True for an account from before the bleaching release that hasn't seen the walkthrough. */
export const getIsEligibleForBleachingWalkthrough = (currentUser: CurrentUser) =>
  getIsAccountFromBeforeRelease(currentUser, BLEACHING_PIT_LIT_ANNOUNCEMENT.releasedOn) &&
  localStorage.getItem(getSeenKey(currentUser)) !== 'true'

const setRing = (element: HTMLElement, isOn: boolean) => {
  element.style.outline = isOn ? `3px solid ${theme.color.callout}` : ''
  element.style.outlineOffset = isOn ? '-3px' : ''
}

/**
 * Walks someone through recording bleaching the first time they open a Benthic PIT or LIT
 * record: the Include bleaching observations row, then the Bleaching column once it is Yes.
 * Returns handlers for the include bleaching select to call on the person's own changes.
 */
export const useBleachingWalkthrough = (includeBleaching: string) => {
  const { t } = useTranslation()
  const { currentUser } = useCurrentUser()
  const [phase, setPhase] = useState<Phase>('off')
  const isBleachingOn = isIncludeBleachingOn(includeBleaching)

  useEffect(
    function startOnFirstOpen() {
      if (!getIsEligibleForBleachingWalkthrough(currentUser)) {
        return undefined
      }

      const startTimer = setTimeout(() => {
        // Marked on showing, so leaving or reloading mid-walkthrough doesn't bring it back.
        localStorage.setItem(getSeenKey(currentUser), 'true')
        setPhase('fieldStep')
      }, START_DELAY_MS)

      return () => clearTimeout(startTimer)
    },
    [currentUser],
  )

  useEffect(
    function showPhase() {
      if (phase === 'hiddenUntilYes') {
        document.getElementById(SELECT_ID)?.focus()

        return undefined
      }

      const isFieldStep = phase === 'fieldStep'
      const element =
        phase === 'off'
          ? null
          : document.querySelector<HTMLElement>(isFieldStep ? FIELD_SELECTOR : COLUMN_SELECTOR)

      if (!element) {
        return undefined
      }

      let isTornDownByEffect = false
      let nextButtonTextKey = 'buttons.done'

      if (isFieldStep) {
        nextButtonTextKey = isBleachingOn ? 'buttons.next_page' : 'bleaching_walkthrough.got_it'
      }

      const tour = driver({
        animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        smoothScroll: false,
        stagePadding: 6,
        stageRadius: 4,
        overlayClickBehavior: 'none',
        onPopoverRender: (popover) => {
          popover.arrow.remove()
          popover.closeButton.setAttribute('aria-label', t('buttons.close'))
          // driver.js's own 12px buttons are hard to hit; this matches the demo project tour.
          for (const button of [popover.nextButton, popover.previousButton]) {
            button.style.fontSize = '16px'
            button.style.padding = '6px 14px'
          }

          if (!isFieldStep) {
            const guideLink = document.createElement('a')
            guideLink.href = links.bleachingPitLitDocs
            guideLink.target = '_blank'
            guideLink.rel = 'noopener noreferrer'
            guideLink.textContent = t('release_announcements.bleaching.guide_label')
            guideLink.style.display = 'block'
            guideLink.style.marginTop = '8px'
            guideLink.style.fontSize = 'inherit'
            popover.description.append(guideLink)
          }
        },
        onNextClick: () => {
          if (!isFieldStep) {
            setPhase('off')
          } else if (isBleachingOn) {
            setPhase('columnStep')
          } else {
            setPhase('hiddenUntilYes')
          }
        },
        onPrevClick: () => setPhase('off'),
        onDestroyed: () => {
          if (!isTornDownByEffect) {
            setPhase('off')
          }
        },
      })

      setRing(element, true)
      tour.highlight({
        element,
        popover: {
          title: t(
            isFieldStep
              ? 'bleaching_walkthrough.field_title'
              : 'bleaching_walkthrough.column_title',
          ),
          description: t(
            isFieldStep ? 'bleaching_walkthrough.field_text' : 'bleaching_walkthrough.column_text',
          ),
          side: 'bottom',
          align: 'start',
          showButtons:
            isFieldStep && !isBleachingOn ? ['previous', 'next', 'close'] : ['next', 'close'],
          prevBtnText: t('bleaching_walkthrough.skip'),
          nextBtnText: t(nextButtonTextKey),
        },
      })

      return () => {
        isTornDownByEffect = true
        setRing(element, false)
        tour.destroy()
      }
    },
    // isBleachingOn redraws the field step when the person changes the field under it, so its
    // buttons match the value.
    [phase, isBleachingOn, t],
  )

  const handleIncludeBleachingSwitch = useCallback((newValue: string) => {
    setPhase((currentPhase) => {
      if (isIncludeBleachingOn(newValue)) {
        return currentPhase === 'fieldStep' || currentPhase === 'hiddenUntilYes'
          ? 'columnStep'
          : currentPhase
      }

      return currentPhase === 'columnStep' ? 'off' : currentPhase
    })
  }, [])

  const endWalkthrough = useCallback(() => setPhase('off'), [])

  return { handleIncludeBleachingSwitch, endWalkthrough }
}
