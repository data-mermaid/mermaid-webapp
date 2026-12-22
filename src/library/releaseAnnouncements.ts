import type { CurrentUser } from '../App/mermaidData/mermaidDataTypes'
import type { TranslationKey } from '../types/TranslationKey'
import { links } from '../link_constants'
import { getCurrentUserOptionalFeature } from './getCurrentUserOptionalFeature'
import bleachingFieldImage from '../assets/release-announcements/bleaching-field.png'
import bleachingColumnImage from '../assets/release-announcements/bleaching-column.png'
import bleachingSummaryImage from '../assets/release-announcements/bleaching-summary.png'
import bleachingExploreImage from '../assets/release-announcements/bleaching-explore.png'

interface AnnouncementImage {
  src: string
  // Half the file's pixel width: screenshots are taken at 2x so they stay sharp on high-density
  // screens.
  width: number
  altKey: TranslationKey
  captionKey?: TranslationKey
}

interface AnnouncementStep {
  titleKey: TranslationKey
  textKey: TranslationKey
  images: AnnouncementImage[]
}

export interface ReleaseAnnouncement {
  id: string
  // A UTC date (YYYY-MM-DD). Only accounts created before it get the announcement: anyone newer
  // never used Collect without the feature, so there is nothing to announce to them.
  releasedOn: string
  featureFlag: string
  guideUrl: string
  guideLabelKey: TranslationKey
  steps: AnnouncementStep[]
}

export const BLEACHING_PIT_LIT_ANNOUNCEMENT: ReleaseAnnouncement = {
  id: 'bleaching-pit-lit',
  releasedOn: '2026-12-18',
  featureFlag: 'pitlit_bleaching',
  guideUrl: links.bleachingPitLitDocs,
  guideLabelKey: 'release_announcements.bleaching.guide_label',
  steps: [
    {
      titleKey: 'release_announcements.bleaching.record_title',
      textKey: 'release_announcements.bleaching.record_text',
      images: [
        {
          src: bleachingFieldImage,
          width: 560,
          altKey: 'release_announcements.bleaching.field_image_alt',
        },
        {
          src: bleachingColumnImage,
          width: 1081,
          altKey: 'release_announcements.bleaching.column_image_alt',
        },
      ],
    },
    {
      titleKey: 'release_announcements.bleaching.summary_title',
      textKey: 'release_announcements.bleaching.summary_text',
      images: [
        {
          src: bleachingSummaryImage,
          width: 270,
          altKey: 'release_announcements.bleaching.summary_image_alt',
        },
      ],
    },
    {
      titleKey: 'release_announcements.bleaching.explore_title',
      textKey: 'release_announcements.bleaching.explore_text',
      images: [
        {
          src: bleachingExploreImage,
          width: 447,
          altKey: 'release_announcements.bleaching.explore_image_alt',
          captionKey: 'release_announcements.bleaching.explore_image_caption',
        },
      ],
    },
  ],
}

// Newest first.
const RELEASE_ANNOUNCEMENTS = [BLEACHING_PIT_LIT_ANNOUNCEMENT]

/**
 * True when the account was created before the UTC release date. An account with no created date
 * can't be placed before the release, so it counts as newer.
 */
export const getIsAccountFromBeforeRelease = (currentUser: CurrentUser, releasedOn: string) =>
  !!currentUser.created_on && new Date(currentUser.created_on) < new Date(`${releasedOn}T00:00:00Z`)

const getSeenKey = (currentUser: CurrentUser) => `release-announcements-seen:${currentUser.id}`

const getSeenAnnouncementIds = (currentUser: CurrentUser): string[] =>
  JSON.parse(localStorage.getItem(getSeenKey(currentUser)) ?? '[]')

/** Marks the announcement seen for this user in this browser. */
export const markAnnouncementSeen = (currentUser: CurrentUser, announcementId: string) =>
  localStorage.setItem(
    getSeenKey(currentUser),
    JSON.stringify([...new Set([...getSeenAnnouncementIds(currentUser), announcementId])]),
  )

/**
 * Returns the newest announcement this user qualifies for, unless they've closed it in this
 * browser. Older ones never show, so a returning user gets one pop-up, not a queue.
 */
export const getReleaseAnnouncementToShow = (
  currentUser: CurrentUser,
): ReleaseAnnouncement | undefined => {
  const newestForUser = RELEASE_ANNOUNCEMENTS.find(
    ({ releasedOn, featureFlag }) =>
      getIsAccountFromBeforeRelease(currentUser, releasedOn) &&
      !!getCurrentUserOptionalFeature(currentUser, featureFlag).enabled,
  )

  return newestForUser && !getSeenAnnouncementIds(currentUser).includes(newestForUser.id)
    ? newestForUser
    : undefined
}
