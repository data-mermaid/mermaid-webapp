import * as Sentry from '@sentry/react'
import { beforeAll, describe, expect, test, vi } from 'vitest'

import { guardDomMutationsAgainstBrowserTranslation } from './guardDomMutationsAgainstBrowserTranslation'

vi.mock('@sentry/react', () => ({ addBreadcrumb: vi.fn() }))

const createParentWithTwoChildren = () => {
  const parent = document.createElement('div')
  const first = document.createElement('span')
  const second = document.createElement('span')

  parent.appendChild(first)
  parent.appendChild(second)

  return { parent, first, second }
}

describe('guardDomMutationsAgainstBrowserTranslation', () => {
  beforeAll(() => {
    guardDomMutationsAgainstBrowserTranslation()
    // A second call must not wrap the methods again.
    guardDomMutationsAgainstBrowserTranslation()
  })

  test('insertBefore with a detached reference node appends the new node instead of throwing', () => {
    const { parent, second } = createParentWithTwoChildren()
    const newNode = document.createElement('p')

    parent.removeChild(second)

    expect(() => parent.insertBefore(newNode, second)).not.toThrow()
    expect(newNode.parentNode).toBe(parent)
    expect(parent.lastChild).toBe(newNode)
    expect(Sentry.addBreadcrumb).toHaveBeenCalled()
  })

  test('removeChild with a detached child returns the child instead of throwing', () => {
    const { parent, first } = createParentWithTwoChildren()

    parent.removeChild(first)

    expect(() => parent.removeChild(first)).not.toThrow()
    expect(parent.removeChild(first)).toBe(first)
    expect(parent.childNodes).toHaveLength(1)
  })

  test('insertBefore and removeChild still work normally for attached nodes', () => {
    const { parent, first, second } = createParentWithTwoChildren()
    const newNode = document.createElement('p')

    parent.insertBefore(newNode, second)
    expect(Array.from(parent.childNodes)).toEqual([first, newNode, second])

    parent.insertBefore(document.createElement('b'), null)
    expect(parent.childNodes).toHaveLength(4)

    expect(parent.removeChild(first)).toBe(first)
    expect(first.parentNode).toBeNull()
  })
})
