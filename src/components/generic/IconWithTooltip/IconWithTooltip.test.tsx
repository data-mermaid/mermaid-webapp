import { expect, test, vi } from 'vitest'
import '@testing-library/jest-dom'
import React from 'react'
import userEvent from '@testing-library/user-event'
import {
  renderAuthenticatedOnline,
  screen,
  waitFor,
} from '../../../testUtilities/testingLibraryWithHelpers'
import IconWithTooltip from './IconWithTooltip'

const renderIconWithTooltip = () =>
  renderAuthenticatedOnline(
    <>
      <p>outside the panel</p>
      <IconWithTooltip ariaLabel="fake info" tooltipContent={<p>fake panel content</p>} />
    </>,
  )

test('IconWithTooltip opens its panel on a click of the icon and closes it on a second click', async () => {
  const user = userEvent.setup()
  renderIconWithTooltip()

  expect(screen.queryByText('fake panel content')).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'fake info' }))
  expect(await screen.findByText('fake panel content')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'fake info' }))
  await waitFor(() => expect(screen.queryByText('fake panel content')).not.toBeInTheDocument())
})

test('IconWithTooltip closes its panel on a click outside it and stays open on a click inside it', async () => {
  const user = userEvent.setup()
  renderIconWithTooltip()

  await user.click(screen.getByRole('button', { name: 'fake info' }))
  await user.click(await screen.findByText('fake panel content'))

  expect(screen.getByRole('button', { name: 'fake info' })).toHaveAccessibleDescription(
    'fake panel content',
  )

  await user.click(screen.getByText('outside the panel'))
  await waitFor(() => expect(screen.queryByText('fake panel content')).not.toBeInTheDocument())
})

test('IconWithTooltip closes only its panel on Escape, and passes Escape on once the panel is closed', async () => {
  const user = userEvent.setup()
  const handleWindowEscape = vi.fn()
  const recordEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      handleWindowEscape()
    }
  }
  window.addEventListener('keydown', recordEscape)
  renderIconWithTooltip()

  await user.click(screen.getByRole('button', { name: 'fake info' }))
  expect(await screen.findByText('fake panel content')).toBeInTheDocument()

  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByText('fake panel content')).not.toBeInTheDocument())
  expect(handleWindowEscape).not.toHaveBeenCalled()

  await user.keyboard('{Escape}')
  expect(handleWindowEscape).toHaveBeenCalledTimes(1)

  window.removeEventListener('keydown', recordEscape)
})
