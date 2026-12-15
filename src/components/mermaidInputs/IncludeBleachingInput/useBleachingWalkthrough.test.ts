import { expect, test } from 'vitest'
import { getIsEligibleForBleachingWalkthrough } from './useBleachingWalkthrough'

const existingUser = {
  id: 'existing-user',
  created_on: '2026-12-17T23:59:59Z',
  first_name: '',
  last_name: '',
  full_name: '',
  email: '',
}

test.each([
  ['before the release', '2026-12-17T23:59:59Z', true],
  ['on the release date', '2026-12-18T00:00:00Z', false],
])('an account created %s gets the walkthrough: %s', (_description, createdOn, isEligible) => {
  expect(getIsEligibleForBleachingWalkthrough({ ...existingUser, created_on: createdOn })).toBe(
    isEligible,
  )
})
