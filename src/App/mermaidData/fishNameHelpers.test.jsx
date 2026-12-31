import { expect, test } from 'vitest'

import { getFishNameTable } from './fishNameHelpers'

test('getFishNameTable returns null for a fish name id that is not in any list', () => {
  const table = getFishNameTable({
    fishFamilies: [],
    fishGroupings: [],
    fishGenera: [],
    fishSpecies: [],
    choices: {},
    fishNameId: 'unknown-id',
  })

  expect(table).toBeNull()
})
