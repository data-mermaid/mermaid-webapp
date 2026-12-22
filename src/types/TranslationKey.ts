import type translation from '../locales/en/translation.json'

type PluralSuffix = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other'

type LeafKeys<Dictionary> = {
  [Key in keyof Dictionary & string]: Dictionary[Key] extends string
    ? Key extends `${infer Base}_${PluralSuffix}`
      ? Base | Key
      : Key
    : `${Key}.${LeafKeys<Dictionary[Key]>}`
}[keyof Dictionary & string]

/** Every key `t()` can look up in the English dictionary, for example `'buttons.close'`. */
export type TranslationKey = LeafKeys<typeof translation>
