import { expect, test } from 'vitest'
import en from './en/translation.json'

// Lokalise reads a key ending in an i18next plural suffix as one form of a plural key. A lone
// `_zero` key becomes a plural with no English forms, so the next pull drops it from every
// language. A plural suffix is only safe as part of a group that has the `_other` form.
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/

const getLonePluralKeys = (translations: Record<string, unknown>, path = ''): string[] =>
  Object.entries(translations).flatMap(([key, value]) => {
    const fullKey = path ? `${path}.${key}` : key

    if (value && typeof value === 'object') {
      return getLonePluralKeys(value as Record<string, unknown>, fullKey)
    }

    const isLonePlural =
      PLURAL_SUFFIX.test(key) && !(`${key.replace(PLURAL_SUFFIX, '')}_other` in translations)

    return isLonePlural ? [fullKey] : []
  })

test('no English key ends in a plural suffix unless it belongs to a plural group', () => {
  expect(getLonePluralKeys(en)).toEqual([])
})

// tsc checks the keys in TypeScript files (see i18next.d.ts), but not in JavaScript ones. This finds
// keys written out as the first argument of t() or as a JSX prop, not keys built at runtime.
const javaScriptSources = import.meta.glob<string>(['../**/*.{js,jsx}', '!../**/*.test.{js,jsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
})
const KEY_USAGE = /(?:\bt\(\s*|\b(?:i18nKey|translationKey)=\{?)(['"`])([^'"`$]+)\1/g

const isEnglishKey = (key: string) => {
  const path = key.split('.')
  const lastPart = path.pop()
  const parent = path.reduce<Record<string, unknown> | undefined>(
    (node, part) => node?.[part] as Record<string, unknown> | undefined,
    en,
  )

  return ['', '_one', '_other'].some((suffix) => typeof parent?.[lastPart + suffix] === 'string')
}

test('every translation key written out in a JavaScript file exists in English', () => {
  const usages = Object.entries(javaScriptSources).flatMap(([file, source]) =>
    Array.from(source.matchAll(KEY_USAGE), ([, , key]) => ({ file, key })),
  )

  expect(usages).not.toEqual([])
  expect(usages.filter(({ key }) => !isEnglishKey(key))).toEqual([])
})
