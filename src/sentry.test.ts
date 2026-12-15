import type { ErrorEvent } from '@sentry/react'
import { beforeSend } from './sentry'

const maplibreFrame = (fn: string) => ({
  filename: '../../node_modules/maplibre-gl/dist/maplibre-gl.mjs',
  function: fn,
})

const appFrame = {
  filename: '/assets/src/components/pages/Sites/Sites.tsx',
  function: 'loadSites',
}

const buildEvent = (type: string, frames: { filename: string; function: string }[]) =>
  ({
    type: undefined,
    exception: {
      values: [{ type, value: 'signal is aborted without reason', stacktrace: { frames } }],
    },
  }) as ErrorEvent

describe('beforeSend', () => {
  test('drops an AbortError whose frames are all in maplibre-gl', () => {
    const event = buildEvent('AbortError', [
      maplibreFrame('_render'),
      maplibreFrame('_cleanUpRasterTiles'),
      maplibreFrame('abortTile'),
    ])

    expect(beforeSend(event)).toBeNull()
  })

  test('keeps an AbortError with any frame outside maplibre-gl', () => {
    const event = buildEvent('AbortError', [appFrame, maplibreFrame('abortTile')])

    expect(beforeSend(event)).toBe(event)
  })

  test('keeps a non-AbortError with only maplibre-gl frames', () => {
    const event = buildEvent('TypeError', [maplibreFrame('_render'), maplibreFrame('abortTile')])

    expect(beforeSend(event)).toBe(event)
  })

  test('keeps an AbortError with no stack frames', () => {
    const event = buildEvent('AbortError', [])

    expect(beforeSend(event)).toBe(event)
  })
})
