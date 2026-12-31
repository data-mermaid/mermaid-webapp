/* eslint-disable @typescript-eslint/prefer-function-type -- only interfaces merge with the originals */
import type { DefaultNamespace, Namespace, TOptions } from 'i18next'
import type { ReactElement } from 'react'
import type { TransProps } from 'react-i18next/TransWithoutContext'
import type translation from './src/locales/en/translation.json'
import type { TranslationKey } from './src/types/TranslationKey'

// i18next's own key types need strictNullChecks: without it they reject every key, valid or not.
// The overloads below accept the valid ones. Once tsconfig turns strictNullChecks on, delete them
// and keep only CustomTypeOptions.
declare module 'i18next' {
  interface CustomTypeOptions {
    // Keyed by namespace, not by language.
    resources: {
      translation: typeof translation
    }
  }

  // The type parameters are unused, but must match i18next's declaration for the two to merge.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface TFunction<Ns extends Namespace = DefaultNamespace, KPrefix = undefined> {
    (key: TranslationKey, options?: TOptions): string
  }
}

declare module 'react-i18next/TransWithoutContext' {
  interface TransLegacy {
    (props: Omit<TransProps<never>, 'i18nKey'> & { i18nKey: TranslationKey }): ReactElement
  }
}
