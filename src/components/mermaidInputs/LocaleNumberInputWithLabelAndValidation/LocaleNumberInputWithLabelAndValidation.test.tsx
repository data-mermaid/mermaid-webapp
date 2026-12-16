import React from 'react'
import {
  screen,
  renderUnauthenticatedOffline,
} from '../../../testUtilities/testingLibraryWithHelpers'
import LocaleNumberInputWithLabelAndValidation from './LocaleNumberInputWithLabelAndValidation'

const VALIDATION_PATH = 'data.quadrat_transect.depth'

type FormValues = Record<string, string | number | null>

// Only the parts of formik the wrapper reads. The values do not change when setFieldValue is
// called, so each test sees exactly what the wrapper asked formik to store.
const getStubFormik = (values: FormValues) => ({
  values,
  setFieldValue: vi.fn(),
  handleBlur: vi.fn(),
})

interface RenderFieldOptions {
  values: FormValues
  decimalPlaces?: number
  withThousandSeparator?: boolean
  onChange?: (value: number | null) => void
}

const renderField = ({
  values,
  decimalPlaces,
  withThousandSeparator,
  onChange,
}: RenderFieldOptions) => {
  const formik = getStubFormik(values)
  const markFieldValidationsStale = vi.fn()

  const view = renderUnauthenticatedOffline(
    <LocaleNumberInputWithLabelAndValidation
      formik={formik}
      id="depth"
      label="Depth"
      testId="depth"
      unit="m"
      decimalPlaces={decimalPlaces}
      withThousandSeparator={withThousandSeparator}
      validationPath={VALIDATION_PATH}
      markFieldValidationsStale={markFieldValidationsStale}
      onChange={onChange}
    />,
  )

  return { ...view, formik, markFieldValidationsStale }
}

describe('LocaleNumberInputWithLabelAndValidation', () => {
  it('stores a comma-decimal value as a number and marks the validations stale', async () => {
    const originalLanguage = navigator.language
    Object.defineProperty(navigator, 'language', { value: 'de-DE', configurable: true })
    try {
      const { user, formik, markFieldValidationsStale } = renderField({
        values: { depth: null },
        decimalPlaces: 1,
      })

      await user.type(screen.getByTestId('depth-input'), '1,5')

      expect(formik.setFieldValue).toHaveBeenLastCalledWith('depth', 1.5)
      expect(markFieldValidationsStale).toHaveBeenLastCalledWith({
        validationPath: VALIDATION_PATH,
      })
    } finally {
      Object.defineProperty(navigator, 'language', { value: originalLanguage, configurable: true })
    }
  })

  it('shows a value stored as a string and leaves it alone across focus and blur', async () => {
    const { user, formik, markFieldValidationsStale } = renderField({
      values: { depth: '5.0' },
      decimalPlaces: 1,
    })

    expect(screen.getByTestId('depth-input')).toHaveValue('5')

    await user.click(screen.getByTestId('depth-input'))
    await user.tab()

    expect(formik.setFieldValue).not.toHaveBeenCalled()
    expect(markFieldValidationsStale).not.toHaveBeenCalled()
  })

  it('rounds a stored value to decimalPlaces on blur', async () => {
    const { user, formik } = renderField({ values: { depth: '5.56' }, decimalPlaces: 1 })

    await user.click(screen.getByTestId('depth-input'))
    await user.tab()

    expect(formik.setFieldValue).toHaveBeenLastCalledWith('depth', 5.6)
  })

  it('stores null when the field is emptied', async () => {
    const { user, formik } = renderField({ values: { depth: 5 }, decimalPlaces: 1 })

    await user.clear(screen.getByTestId('depth-input'))

    expect(formik.setFieldValue).toHaveBeenLastCalledWith('depth', null)
  })

  it('does not group thousands when withThousandSeparator is false', () => {
    renderField({ values: { depth: 1001 }, decimalPlaces: 0, withThousandSeparator: false })

    expect(screen.getByTestId('depth-input')).toHaveValue('1001')
  })

  it('calls a passed onChange instead of the default handler', async () => {
    const onChange = vi.fn()
    const { user, formik, markFieldValidationsStale } = renderField({
      values: { depth: null },
      decimalPlaces: 1,
      onChange,
    })

    await user.type(screen.getByTestId('depth-input'), '2')

    expect(onChange).toHaveBeenLastCalledWith(2)
    expect(formik.setFieldValue).not.toHaveBeenCalled()
    expect(markFieldValidationsStale).not.toHaveBeenCalled()
  })
})
