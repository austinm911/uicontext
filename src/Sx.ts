import * as stylex from "@stylexjs/stylex"
import type { StyleXStyles, Theme, VarGroup } from "@stylexjs/stylex"

export type Style = StyleXStyles | Theme<VarGroup<Record<never, never>>> | false | null | undefined

export type SxAttrs = { readonly class: string | undefined; readonly style: string | undefined }

/** Apply StyleX styles and themes to Effect UI's HTML builder. Later styles take precedence. */
export const sx = (...styles: ReadonlyArray<Style>): SxAttrs => {
	const { class: className, style } = stylex.attrs(...styles)
	return { class: className, style }
}
