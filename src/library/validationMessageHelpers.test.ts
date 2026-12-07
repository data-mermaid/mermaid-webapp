import type { ReactElement } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { createInstance } from 'i18next'
import i18n from '../../i18n'
import en from '../locales/en/translation.json'
import { getMessageColumns, getValidationMessage } from './validationMessageHelpers'

// Tests run i18n in cimode, which skips plural keys and formatters, so this renders the
// helper's own call through a real English instance
const renderThroughRealEnglish = async () => {
  const english = createInstance()
  await english.init({ lng: 'en', resources: { en: { translation: en } } })
  vi.spyOn(i18n, 't').mockImplementation(english.t.bind(english))
}

// Lokalise owns the English wording, so expected messages come from the en file's templates.
// The tests then pin the plural form chosen and the list formatting, not the sentence.
const fillTemplate = (template: string, value: string) => template.replace(/\{\{[^}]+\}\}/, value)
const messages = en.validation_messages

describe('getValidationMessage for required', () => {
  test('names the observation column the API validator name carries', () => {
    expect(getValidationMessage({ code: 'required', name: 'size_list_required_validator' })).toBe(
      'validation_messages.required_size',
    )
    expect(
      getValidationMessage({ code: 'required', name: 'fish_attribute_list_required_validator' }),
    ).toBe('validation_messages.required_fish_name')
  })

  test('stays plain for a form field, whose validator name has no column', () => {
    expect(getValidationMessage({ code: 'required', name: 'required_validator' })).toBe(
      'validation_messages.required',
    )
  })

  test('stays plain when the validation has no name', () => {
    expect(getValidationMessage({ code: 'required' })).toBe('validation_messages.required')
  })

  test('size_bin_required asks for the size bin, which is what is missing', () => {
    expect(getValidationMessage({ code: 'size_bin_required' })).toBe(
      'validation_messages.size_bin_required',
    )
  })
})

describe('getValidationMessage for ranges and thresholds', () => {
  test('sample time shows its range without seconds', () => {
    const tSpy = vi.spyOn(i18n, 't')

    getValidationMessage({
      code: 'sample_time_out_of_range',
      context: { time_range: ['06:00:00', '19:00:00'] },
    })

    expect(tSpy).toHaveBeenCalledWith('validation_messages.outside_of_range', {
      min: '06:00',
      max: '19:00',
    })
  })

  test('transect length shows its range', () => {
    const tSpy = vi.spyOn(i18n, 't')

    getValidationMessage({
      code: 'len_surveyed_out_of_range',
      context: { len_surveyed_range: [1, 999] },
    })

    expect(tSpy).toHaveBeenCalledWith('validation_messages.outside_of_range', { min: 1, max: 999 })
  })

  test('both depth codes share one message naming the maximum', () => {
    const tSpy = vi.spyOn(i18n, 't')

    getValidationMessage({ code: 'invalid_depth', context: { depth_range: [0, 40] } })
    getValidationMessage({ code: 'max_depth', context: { depth_range: [0, 40] } })

    expect(tSpy).toHaveBeenNthCalledWith(1, 'validation_messages.depth_out_of_range', { max: 40 })
    expect(tSpy).toHaveBeenNthCalledWith(2, 'validation_messages.depth_out_of_range', { max: 40 })
  })

  test('threshold codes use the zero messages from the audit sheet', () => {
    expect(getValidationMessage({ code: 'invalid_interval_start' })).toBe(
      'validation_messages.zero_or_greater',
    )
    expect(getValidationMessage({ code: 'not_positive_integer' })).toBe(
      'validation_messages.zero_or_greater',
    )
    expect(getValidationMessage({ code: 'invalid_interval_size' })).toBe(
      'validation_messages.size_not_positive',
    )
    expect(getValidationMessage({ code: 'invalid_quadrat_size' })).toBe(
      'validation_messages.size_not_positive',
    )
  })
})

describe('getValidationMessage for observation counts and renamed messages', () => {
  test('observation count messages name the bound that was crossed', () => {
    const tSpy = vi.spyOn(i18n, 't')
    const context = { observation_count_range: [5, 200] as [number, number] }

    getValidationMessage({ code: 'too_few_observations', context })
    getValidationMessage({ code: 'too_many_observations', context })

    expect(tSpy).toHaveBeenCalledWith('validation_messages.too_few_observations', { min: 5 })
    expect(tSpy).toHaveBeenCalledWith('validation_messages.too_many_observations', { max: 200 })
  })

  test('observation row thresholds name the count column', () => {
    expect(getValidationMessage({ code: 'invalid_fish_count' })).toBe(
      'validation_messages.count_zero_or_greater',
    )
    expect(getValidationMessage({ code: 'invalid_invert_count' })).toBe(
      'validation_messages.count_not_positive',
    )
  })

  test('maximums name the limit the API sends. Quadrat size rejects the limit itself', () => {
    const tSpy = vi.spyOn(i18n, 't')

    getValidationMessage({ code: 'max_interval_size', context: { interval_size_range: [0, 10] } })
    getValidationMessage({ code: 'max_interval_start', context: { interval_start_range: [0, 10] } })
    getValidationMessage({ code: 'max_quadrat_size', context: { quadrat_size_range: [0, 10] } })

    expect(tSpy).toHaveBeenNthCalledWith(1, 'validation_messages.maximum_metres', { max: 10 })
    expect(tSpy).toHaveBeenNthCalledWith(2, 'validation_messages.maximum_metres', { max: 10 })
    expect(tSpy).toHaveBeenNthCalledWith(3, 'validation_messages.less_than_square_metres', {
      max: 10,
    })
  })

  test('depth precision names the number of decimal places', () => {
    const tSpy = vi.spyOn(i18n, 't')

    getValidationMessage({ code: 'excessive_precision', context: { decimal_places: 1 } })

    expect(tSpy).toHaveBeenCalledWith('validation_messages.decimal_places_exceeded', { count: 1 })
  })

  test('missing quadrat numbers use the singular message for one quadrat and list several with "and"', async () => {
    await renderThroughRealEnglish()

    const getMessage = (numbers: number[]) =>
      getValidationMessage({
        code: 'missing_quadrat_numbers',
        context: { missing_quadrat_numbers: numbers },
      })

    expect(getMessage([2])).toBe(fillTemplate(messages.missing_quadrats_one, '2'))
    expect(getMessage([2, 4])).toBe(fillTemplate(messages.missing_quadrats_other, '2 and 4'))
    expect(getMessage([2, 4, 6])).toBe(fillTemplate(messages.missing_quadrats_other, '2, 4, and 6'))
  })

  test('missing intervals use the singular message for one interval and list several with "and"', async () => {
    await renderThroughRealEnglish()

    const getMessage = (intervals: number[]) =>
      getValidationMessage({
        code: 'missing_intervals',
        context: { missing_intervals: intervals },
      })

    expect(getMessage([25])).toBe(fillTemplate(messages.missing_interval_numbers_one, '25'))
    expect(getMessage([25, 25.25])).toBe(
      fillTemplate(messages.missing_interval_numbers_other, '25 and 25.25'),
    )
    expect(getMessage([9, 10, 11])).toBe(
      fillTemplate(messages.missing_interval_numbers_other, '9, 10, and 11'),
    )
  })

  test('invalid number of points uses the singular message for one quadrat and lists several with "and"', async () => {
    await renderThroughRealEnglish()

    const getMessage = (quadratNumbers: number[]) =>
      getValidationMessage({
        code: 'invalid_number_of_points',
        context: { invalid_quadrat_numbers: quadratNumbers },
      })

    expect(getMessage([2])).toBe(
      fillTemplate(messages.invalid_number_of_points_in_quadrats_one, '2'),
    )
    expect(getMessage([2, 3])).toBe(
      fillTemplate(messages.invalid_number_of_points_in_quadrats_other, '2 and 3'),
    )
    expect(getMessage([2, 3, 5])).toBe(
      fillTemplate(messages.invalid_number_of_points_in_quadrats_other, '2, 3, and 5'),
    )
  })

  test('renamed messages point at their new keys', () => {
    expect(getValidationMessage({ code: 'invalid_fish_size' })).toBe(
      'validation_messages.invalid_size',
    )
    expect(getValidationMessage({ code: 'max_fish_size' })).toBe(
      'validation_messages.size_larger_than_maximum_observed',
    )
    expect(getValidationMessage({ code: 'diff_num_images' })).toBe(
      'validation_messages.quadrat_count_differs_from_photos',
    )
    expect(getValidationMessage({ code: 'unconfirmed_annotation' })).toBe(
      'validation_messages.unconfirmed_annotation',
    )
    expect(getValidationMessage({ code: 'site_not_found' })).toBe(
      'validation_messages.site_not_found_short',
    )
    expect(getValidationMessage({ code: 'future_sample_date' })).toBe(
      'validation_messages.date_in_future',
    )
    expect(getValidationMessage({ code: 'implausibly_old_date' })).toBe(
      'validation_messages.date_before_1900',
    )
    expect(getValidationMessage({ code: 'invert_count_high' })).toBe(
      'validation_messages.count_unusually_high',
    )
    expect(getValidationMessage({ code: 'invert_size_exceeds_maximum' })).toBe(
      'validation_messages.size_larger_than_maximum_expected',
    )
    expect(
      getValidationMessage({
        code: 'missing_quadrat_numbers',
        context: { missing_quadrat_numbers: [2] },
      }),
    ).toBe('validation_messages.missing_quadrats')
    expect(
      getValidationMessage({
        code: 'missing_intervals',
        context: { missing_intervals: [25] },
      }),
    ).toBe('validation_messages.missing_interval_numbers')
    expect(
      getValidationMessage({
        code: 'invalid_number_of_points',
        context: { invalid_quadrat_numbers: [2] },
      }),
    ).toBe('validation_messages.invalid_number_of_points_in_quadrats')
  })
})

describe('getValidationMessage for duplicate sample units', () => {
  test('a duplicate macroinvertebrate transect links to the submitted one', () => {
    const message = getValidationMessage(
      {
        code: 'duplicate_invert_belt_transect',
        context: { duplicate_transect_method: 'su-1', protocol: 'macroinvertebrate' },
      },
      'project-1',
    ) as ReactElement<{ components: { a: ReactElement<{ href: string }> } }>

    expect(message.props.components.a.props.href).toBe(
      '/projects/project-1/submitted/macroinvertebrate/su-1',
    )
  })
})

// Tests run i18n in cimode, which echoes any key back, so a key missing from the English file
// would pass every test above and still render as a raw key. This reads the keys straight from
// the source instead.
const helperSource = Object.values(
  import.meta.glob<string>('./validationMessageHelpers.tsx', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
)[0]

test('every validation message key the helper uses exists in the English translations', () => {
  const usedKeys = [...helperSource.matchAll(/'validation_messages\.([a-z0-9_]+)'/g)].map(
    ([, key]) => key,
  )
  const englishKeys = Object.keys(en.validation_messages)
  const missing = usedKeys.filter(
    (key) => !englishKeys.includes(key) && !englishKeys.includes(`${key}_one`),
  )

  expect(usedKeys.length).toBeGreaterThan(50)
  expect(missing).toEqual([])
})

describe('getValidationMessage for bleaching on Benthic PIT and LIT', () => {
  test('coral rows with no status are counted, with the singular message for one', async () => {
    await renderThroughRealEnglish()

    const getMessage = (count: number) =>
      getValidationMessage({ code: 'missing_bleaching_status', context: { count } })

    expect(getMessage(1)).toBe(fillTemplate(messages.missing_bleaching_status_one, '1'))
    expect(getMessage(3)).toBe(fillTemplate(messages.missing_bleaching_status_other, '3'))
  })
})

describe('getMessageColumns', () => {
  test.each([
    [{ code: 'required', name: 'size_list_required_validator' }, ['size']],
    [{ code: 'required', name: 'fish_attribute_list_required_validator' }, ['attribute']],
    [{ code: 'required', name: 'invert_attribute_list_required_validator' }, ['attribute']],
    [{ code: 'required', name: 'quadrat_number_list_required_validator' }, ['quadrat_number']],
    [{ code: 'max_fish_size' }, ['size']],
    [{ code: 'invalid_fish_count' }, ['count']],
    [{ code: 'invert_count_high' }, ['count']],
    [{ code: 'no_region_match' }, ['attribute']],
    [{ code: 'invalid_score' }, ['score']],
    [{ code: 'not_positive_integer' }, ['quadrat_number']],
    [{ code: 'invalid_total' }, ['total']],
    [
      { code: 'invalid_count', context: { invalid_paths: ['count_pale', 'count_20'] } },
      ['count_pale', 'count_20'],
    ],
    [
      { code: 'invalid_percent_value', context: { invalid_paths: ['percent_soft'] } },
      ['percent_soft'],
    ],
  ])('maps %o to %o', (validation, columns) => {
    expect(getMessageColumns(validation)).toEqual(columns)
  })

  test.each([
    [{ code: 'duplicate_values' }],
    [{ code: 'some_code_with_no_column' }],
    [{ code: 'required', name: 'required_validator' }],
    [{ code: 'invalid_count' }],
  ])('marks no cell for %o', (validation) => {
    expect(getMessageColumns(validation)).toEqual([])
  })
})
