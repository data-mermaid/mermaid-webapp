import '@testing-library/jest-dom'
import React from 'react'
import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'

import { getFishNameTable } from './fishNameHelpers'

const choices = {
  fishgrouptrophics: { data: [] },
  fishgroupfunctions: { data: [] },
  fishgroupsizes: { data: [] },
}

const fishFamilies = [{ id: 'family-1', name: 'Lethrinidae' }]
const fishGenera = [{ id: 'genus-1', name: 'Lethrinus', family: 'family-1' }]
const fishSpecies = [
  {
    id: 'species-1',
    name: 'rubrioperculatus',
    display_name: 'Lethrinus rubrioperculatus',
    genus: 'genus-1',
    biomass_constant_a: 0.1,
    biomass_constant_b: 0.2,
    biomass_constant_c: 0.3,
  },
]
const fishGroupings = [{ id: 'grouping-1', name: 'Some grouping', fish_attributes: [] }]

test('getFishNameTable does not throw and returns null when fishNameId matches no fish name', () => {
  const getTable = () =>
    getFishNameTable({
      fishFamilies,
      fishGroupings,
      choices,
      fishGenera,
      fishSpecies,
      fishNameId: 'unknown-id',
    })

  expect(getTable).not.toThrow()
  expect(getTable()).toBeNull()
})

test('getFishNameTable renders the fish name info for a known fishNameId', () => {
  render(
    getFishNameTable({
      fishFamilies,
      fishGroupings,
      choices,
      fishGenera,
      fishSpecies,
      fishNameId: 'species-1',
    }),
  )

  expect(screen.getByText('Lethrinus rubrioperculatus')).toBeInTheDocument()
  expect(screen.getByText('Lethrinidae')).toBeInTheDocument()
})
