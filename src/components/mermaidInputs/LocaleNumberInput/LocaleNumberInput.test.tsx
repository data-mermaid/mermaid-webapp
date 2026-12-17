import { MantineProvider } from '@mantine/core'
import React, { useState } from 'react'
import {
  screen,
  fireEvent,
  renderUnauthenticatedOffline,
} from '../../../testUtilities/testingLibraryWithHelpers'
import LocaleNumberInput from './LocaleNumberInput'
import theme from '../../../theme'

interface ControlledInputProps {
  initialValue?: number | null
  onChangeSpy?: (v: number | null) => void
  onKeyDownSpy?: (key: string, value: number | null) => void
  decimalPlaces?: number
  max?: number
  allowNegatives?: boolean
  disabled?: boolean
  withThousandSeparator?: boolean
  unit?: string
  'data-testid'?: string
}

// Stateful wrapper so the controlled component responds to onChange like it would in a form.
function ControlledInput({
  initialValue = null,
  onChangeSpy,
  onKeyDownSpy,
  ...rest
}: ControlledInputProps) {
  const [value, setValue] = useState<number | null>(initialValue ?? null)
  const handleChange = (v: number | null) => {
    setValue(v)
    onChangeSpy?.(v)
  }
  // Reports the parent's value at keydown, as the observation tables read it on Tab.
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDownSpy?.(event.key, value)
  }
  return (
    <MantineProvider>
      <LocaleNumberInput
        id="test"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        {...rest}
      />
    </MantineProvider>
  )
}

describe('LocaleNumberInput', () => {
  it('calls onChange with null when input is cleared', async () => {
    const onChangeSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(
      <ControlledInput initialValue={1.5} onChangeSpy={onChangeSpy} />,
    )
    const input = screen.getByRole('textbox')
    await user.clear(input)
    expect(onChangeSpy).toHaveBeenLastCalledWith(null)
  })

  it('calls onChange with a number for en-US decimal input', async () => {
    const onChangeSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(<ControlledInput onChangeSpy={onChangeSpy} />)
    const input = screen.getByRole('textbox')
    await user.type(input, '1.5')
    expect(onChangeSpy).toHaveBeenLastCalledWith(1.5)
  })

  it('accepts comma as decimal separator for comma-decimal locales', async () => {
    const originalLanguage = navigator.language
    Object.defineProperty(navigator, 'language', { value: 'de-DE', configurable: true })
    try {
      const onChangeSpy = vi.fn()
      const { user } = renderUnauthenticatedOffline(<ControlledInput onChangeSpy={onChangeSpy} />)
      const input = screen.getByRole('textbox')
      await user.type(input, '1,5')
      expect(onChangeSpy).toHaveBeenLastCalledWith(1.5)
    } finally {
      Object.defineProperty(navigator, 'language', { value: originalLanguage, configurable: true })
    }
  })

  // react-number-format throws on render when the thousands and decimal separators match
  it.each(['es-ES', 'it-IT', 'pl-PL', 'pt-PT'])(
    'renders and accepts typing in %s, which does not group 4-digit numbers',
    async (locale) => {
      const originalLanguage = navigator.language
      Object.defineProperty(navigator, 'language', { value: locale, configurable: true })
      try {
        const onChangeSpy = vi.fn()
        const { user } = renderUnauthenticatedOffline(
          <ControlledInput onChangeSpy={onChangeSpy} decimalPlaces={2} />,
        )
        const input = screen.getByRole('textbox')
        await user.type(input, '1,5')
        expect(onChangeSpy).toHaveBeenLastCalledWith(1.5)
      } finally {
        Object.defineProperty(navigator, 'language', {
          value: originalLanguage,
          configurable: true,
        })
      }
    },
  )

  it('rounds to decimalPlaces on blur', () => {
    // Typed values are rounded as they change, so start from a value the parent supplied.
    const onChangeSpy = vi.fn()
    renderUnauthenticatedOffline(
      <ControlledInput initialValue={1.239} onChangeSpy={onChangeSpy} decimalPlaces={2} />,
    )
    const input = screen.getByRole('textbox')
    fireEvent.focus(input)
    fireEvent.blur(input)
    expect(onChangeSpy).toHaveBeenLastCalledWith(1.24)
  })

  it('passes the rounded value up as it is typed, before blur', async () => {
    const onChangeSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(
      <ControlledInput onChangeSpy={onChangeSpy} decimalPlaces={2} />,
    )
    const input = screen.getByRole('textbox')
    await user.type(input, '1.239')
    expect(onChangeSpy).toHaveBeenLastCalledWith(1.24)
    expect(input).toHaveDisplayValue('1.239')
    fireEvent.blur(input)
    expect(input).toHaveDisplayValue('1.24')
  })

  it('gives a keydown handler the rounded value before blur', async () => {
    // Tab on a table's last cell copies the row from the parent's value, and keydown runs
    // before blur.
    const onKeyDownSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(
      <ControlledInput onKeyDownSpy={onKeyDownSpy} decimalPlaces={2} />,
    )
    const input = screen.getByRole('textbox')
    await user.type(input, '1.239')
    fireEvent.keyDown(input, { key: 'Tab', code: 'Tab' })
    expect(onKeyDownSpy).toHaveBeenLastCalledWith('Tab', 1.24)
  })

  it('passes the number up when an edit leaves a trailing decimal separator, before blur', async () => {
    // Enter can submit a form before the field loses focus.
    const onChangeSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(
      <ControlledInput initialValue={12.3} onChangeSpy={onChangeSpy} decimalPlaces={6} />,
    )
    const input = screen.getByRole('textbox')
    await user.click(input)
    await user.keyboard('{End}{Backspace}')
    expect(input).toHaveDisplayValue('12.')
    expect(onChangeSpy).toHaveBeenLastCalledWith(12)
  })

  it('passes the number up when an edit leaves a trailing comma separator, before blur', async () => {
    const originalLanguage = navigator.language
    Object.defineProperty(navigator, 'language', { value: 'de-DE', configurable: true })
    try {
      const onChangeSpy = vi.fn()
      const { user } = renderUnauthenticatedOffline(
        <ControlledInput initialValue={12.3} onChangeSpy={onChangeSpy} decimalPlaces={6} />,
      )
      const input = screen.getByRole('textbox')
      await user.click(input)
      await user.keyboard('{End}{Backspace}')
      expect(input).toHaveDisplayValue('12,')
      expect(onChangeSpy).toHaveBeenLastCalledWith(12)
    } finally {
      Object.defineProperty(navigator, 'language', { value: originalLanguage, configurable: true })
    }
  })

  it('passes up null when an edit leaves a lone minus sign, before blur', async () => {
    // Enter can submit a form before the field loses focus.
    const onChangeSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(
      <ControlledInput initialValue={-1} onChangeSpy={onChangeSpy} allowNegatives />,
    )
    const input = screen.getByRole('textbox')
    await user.click(input)
    await user.keyboard('{End}{Backspace}')
    expect(input).toHaveDisplayValue('-')
    expect(onChangeSpy).toHaveBeenLastCalledWith(null)
  })

  it('keeps a lone minus sign on screen while a negative number is typed', async () => {
    const onChangeSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(
      <ControlledInput onChangeSpy={onChangeSpy} allowNegatives />,
    )
    const input = screen.getByRole('textbox')
    await user.type(input, '-')
    expect(input).toHaveDisplayValue('-')
    expect(onChangeSpy).toHaveBeenLastCalledWith(null)
    await user.type(input, '5')
    expect(input).toHaveDisplayValue('-5')
    expect(onChangeSpy).toHaveBeenLastCalledWith(-5)
  })

  it('does not round when value already fits within decimalPlaces', async () => {
    const onChangeSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(
      <ControlledInput onChangeSpy={onChangeSpy} decimalPlaces={2} />,
    )
    const input = screen.getByRole('textbox')
    await user.type(input, '1.5')
    const callsBefore = onChangeSpy.mock.calls.length
    fireEvent.blur(input)
    expect(onChangeSpy.mock.calls.length).toBe(callsBefore)
  })

  it('rejects negative values when allowNegatives is false', async () => {
    const onChangeSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(
      <ControlledInput onChangeSpy={onChangeSpy} allowNegatives={false} />,
    )
    const input = screen.getByRole('textbox')
    await user.type(input, '-5')
    // Mantine strips the minus sign; any number passed to onChange must be non-negative
    onChangeSpy.mock.calls.forEach(([value]) => {
      if (typeof value === 'number') {
        expect(value).toBeGreaterThanOrEqual(0)
      }
    })
  })

  it('refuses a keystroke that would go over max and says why', async () => {
    const onChangeSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(
      <ControlledInput onChangeSpy={onChangeSpy} max={100} />,
    )
    const input = screen.getByRole('textbox')
    await user.type(input, '101')
    expect(input).toHaveValue('10')
    expect(onChangeSpy).toHaveBeenLastCalledWith(10)
    expect(screen.getByRole('status')).toHaveTextContent('forms.number_maximum')
  })

  it('refuses a paste that would go over max', async () => {
    const onChangeSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(
      <ControlledInput onChangeSpy={onChangeSpy} max={100} />,
    )
    const input = screen.getByRole('textbox')
    await user.click(input)
    await user.paste('150')
    expect(input).toHaveValue('')
    expect(onChangeSpy).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('forms.number_maximum')
  })

  it('does not step over max with the arrow keys', async () => {
    const onChangeSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(
      <ControlledInput onChangeSpy={onChangeSpy} max={100} />,
    )
    const input = screen.getByRole('textbox')
    await user.type(input, '100')
    await user.keyboard('{ArrowUp}')
    expect(input).toHaveValue('100')
    expect(onChangeSpy).toHaveBeenLastCalledWith(100)
  })

  it('clears the refusal message on the next accepted keystroke', async () => {
    const { user } = renderUnauthenticatedOffline(<ControlledInput max={100} />)
    const input = screen.getByRole('textbox')
    await user.type(input, '101')
    await user.type(input, '{Backspace}5')
    expect(input).toHaveValue('15')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('clears the refusal message on blur', async () => {
    const { user } = renderUnauthenticatedOffline(<ControlledInput max={100} />)
    const input = screen.getByRole('textbox')
    await user.type(input, '101')
    fireEvent.blur(input)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('refuses digits after a decimal separator on a whole-number field', async () => {
    const onChangeSpy = vi.fn()
    const { user } = renderUnauthenticatedOffline(
      <ControlledInput onChangeSpy={onChangeSpy} decimalPlaces={0} />,
    )
    const input = screen.getByRole('textbox')
    await user.type(input, '1.5')
    expect(screen.getByRole('status')).toHaveTextContent('forms.number_whole_only')
    fireEvent.blur(input)
    expect(input).toHaveValue('1')
    expect(onChangeSpy).toHaveBeenLastCalledWith(1)
  })

  it('does not emit a change when an untouched value is focused and blurred', () => {
    // Regression guard: a value arriving as a string made Mantine coerce it on blur, which
    // marked the form dirty and rewrote the stored amount without the user typing anything.
    const onChangeSpy = vi.fn()
    renderUnauthenticatedOffline(
      <ControlledInput initialValue={1234.56} onChangeSpy={onChangeSpy} decimalPlaces={2} />,
    )
    const input = screen.getByRole('textbox')
    fireEvent.focus(input)
    fireEvent.blur(input)
    expect(onChangeSpy).not.toHaveBeenCalled()
  })

  it('does not render stepper controls', () => {
    renderUnauthenticatedOffline(<ControlledInput />)
    // Mantine marks its stepper buttons aria-hidden, so include hidden elements.
    expect(screen.queryByRole('button', { hidden: true })).not.toBeInTheDocument()
  })

  it('asks for the digits-only mobile keypad on a whole-number field', () => {
    renderUnauthenticatedOffline(<ControlledInput decimalPlaces={0} />)
    expect(screen.getByRole('textbox')).toHaveAttribute('inputmode', 'numeric')
  })

  it('asks for the decimal mobile keypad on a fractional field', () => {
    renderUnauthenticatedOffline(<ControlledInput decimalPlaces={2} />)
    expect(screen.getByRole('textbox')).toHaveAttribute('inputmode', 'decimal')
  })

  // The iOS numeric and decimal keypads have no minus key, so a field that accepts negatives
  // asks for the full keyboard instead.
  it('asks for the full keyboard on a fractional field that allows negatives', () => {
    renderUnauthenticatedOffline(<ControlledInput decimalPlaces={6} allowNegatives />)
    expect(screen.getByRole('textbox')).toHaveAttribute('inputmode', 'text')
  })

  it('asks for the full keyboard on a whole-number field that allows negatives', () => {
    renderUnauthenticatedOffline(<ControlledInput decimalPlaces={0} allowNegatives />)
    expect(screen.getByRole('textbox')).toHaveAttribute('inputmode', 'text')
  })

  it('groups thousands with the locale separator by default', () => {
    renderUnauthenticatedOffline(<ControlledInput initialValue={1980} decimalPlaces={0} />)
    expect(screen.getByRole('textbox')).toHaveValue('1,980')
  })

  it('does not group thousands when withThousandSeparator is false', () => {
    renderUnauthenticatedOffline(
      <ControlledInput initialValue={1980} decimalPlaces={0} withThousandSeparator={false} />,
    )
    expect(screen.getByRole('textbox')).toHaveValue('1980')
  })

  it('puts the test id on the input element', () => {
    renderUnauthenticatedOffline(<ControlledInput data-testid="depth-input" />)
    expect(screen.getByTestId('depth-input')).toBe(screen.getByRole('textbox'))
  })

  it('shows a disabled input with a unit on the disabled background', () => {
    renderUnauthenticatedOffline(<ControlledInput initialValue={1} unit="m" disabled />)
    expect(screen.getByRole('textbox')).toHaveStyle({
      backgroundColor: theme.color.disabledInputBackground,
    })
  })
})
