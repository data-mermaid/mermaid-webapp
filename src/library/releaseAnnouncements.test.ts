import { expect, test } from 'vitest'
import { getReleaseAnnouncementToShow, markAnnouncementSeen } from './releaseAnnouncements'

const existingUser = {
  id: 'existing-user',
  created_on: '2026-12-17T23:59:59Z',
  first_name: '',
  last_name: '',
  full_name: '',
  email: '',
  optional_features: [{ label: 'pitlit_bleaching', enabled: true }],
}

test.each([
  ['an account created before the release', existingUser, 'bleaching-pit-lit'],
  [
    'an account created on the release date',
    { ...existingUser, created_on: '2026-12-18T00:00:00Z' },
    undefined,
  ],
  ['an account with no created date', { ...existingUser, created_on: undefined }, undefined],
  [
    'an account without the bleaching feature',
    { ...existingUser, optional_features: [{ label: 'pitlit_bleaching', enabled: false }] },
    undefined,
  ],
])('%s gets announcement %s', (_description, currentUser, expectedId) => {
  expect(getReleaseAnnouncementToShow(currentUser)?.id).toBe(expectedId)
})

test('a seen announcement is not shown again, for that person only', () => {
  markAnnouncementSeen(existingUser, 'bleaching-pit-lit')

  expect(getReleaseAnnouncementToShow(existingUser)).toBeUndefined()
  expect(getReleaseAnnouncementToShow({ ...existingUser, id: 'someone-else' })?.id).toBe(
    'bleaching-pit-lit',
  )
})
