// The English labels every piece speaks to screen readers and in tooltips, by piece. A translation
// gives each key its own text, keeping the `{placeholders}`: see de.ts.

export const en = {
} as const

export type LabelKey = keyof typeof en

/** A translation: every English key, in another language. Leaving one out is a type error. */
export type Translation = { readonly [K in LabelKey]: string }
